/* eslint-disable @typescript-eslint/no-unnecessary-condition */
/* eslint-disable jsx-a11y/click-events-have-key-events */
import { ChevronDown, Lock, Repeat } from 'lucide-react';
import { useCallback, useLayoutEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';

import { Arrow_Data_Transfer_Horizontal_Icon, Check_Circle_Icon } from '@/components/iconSvgs';
import Modal from '@/components/ui/modal';
import { AgentWalletListItem } from '@/services/agent/type';

/* ------------------------------------------------------------------ */
/*  Types                                                               */
/* ------------------------------------------------------------------ */

interface InitiateWalletTransferPayload {
    sourceWalletCode: number;
    destinationWalletCode: number;
    amount: number;
}

interface InitiateWalletTransferResponse {
    reference: string;
    transferFee: number;
    totalDebit: number;
}

interface ConfirmWalletTransferPayload {
    reference: string;
    pin: string;
    amount: number;
    sourceCurrentBalance: number;
    destinationCurrentBalance: number;
}

interface ConfirmWalletTransferResponse {
    updatedSourceBalance: number;
    updatedDestinationBalance: number;
    referenceId: string;
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Mock fee calculation — replace once the backend returns an authoritative fee.
// Wallet-to-wallet moves are typically free/near-free compared to bank payouts.
function computeTransferFee(_amount: number): number {
    return 0;
}

/* ------------------------------------------------------------------ */
/*  Mock API — swap for the real endpoints once they're ready          */
/* ------------------------------------------------------------------ */

const mockWalletTransferApis = {
    initiateTransfer: async (
        payload: InitiateWalletTransferPayload,
    ): Promise<InitiateWalletTransferResponse> => {
        await wait(900);
        const transferFee = computeTransferFee(payload.amount);
        return {
            reference: `WTRF-${Date.now()}`,
            transferFee,
            totalDebit: payload.amount + transferFee,
        };
    },

    confirmTransfer: async (
        payload: ConfirmWalletTransferPayload,
    ): Promise<ConfirmWalletTransferResponse> => {
        await wait(1200);
        // Simulated PIN check — replace with the real validation response.
        if (payload.pin.length !== 4) {
            throw new Error('Incorrect transaction PIN');
        }
        const fee = computeTransferFee(payload.amount);
        return {
            updatedSourceBalance: payload.sourceCurrentBalance - payload.amount - fee,
            updatedDestinationBalance: payload.destinationCurrentBalance + payload.amount,
            referenceId: `WTX ${payload.reference.slice(-8)}`,
        };
    },
};

const formatCurrency = (value: number): string =>
    `₦${value.toLocaleString('en-NG', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;

/* ------------------------------------------------------------------ */
/*  Component                                                            */
/* ------------------------------------------------------------------ */

interface WalletTransferModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
    /** Wallets the user can transfer between. */
    wallets: AgentWalletListItem[];
    /**
     * Preselect (and lock) the source wallet — pass this when opening the
     * modal from within a specific wallet's own page/card so the user can't
     * change which wallet the transfer is debited from.
     */
    defaultSourceWalletId?: number;
    /** Called with the transfer reference when the user taps "View Receipt". */
    onViewReceipt?: (referenceId: string) => void;
}

const WalletTransferModal = ({
    isOpen,
    onClose,
    onSuccess,
    wallets,
    defaultSourceWalletId,
    onViewReceipt,
}: WalletTransferModalProps) => {
    const navigate = useNavigate();

    const [step, setStep] = useState(1);
    const [sourceWalletCode, setSourceWalletCode] = useState<number | null>(
        defaultSourceWalletId ?? null,
    );
    const [sourceDropdownOpen, setSourceDropdownOpen] = useState(false);
    const [destinationWalletCode, setDestinationWalletCode] = useState<number | null>(null);
    const [destinationDropdownOpen, setDestinationDropdownOpen] = useState(false);
    const [amount, setAmount] = useState('');
    const [pin, setPin] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [transferDetails, setTransferDetails] = useState<InitiateWalletTransferResponse | null>(
        null,
    );
    const [successDetails, setSuccessDetails] = useState<ConfirmWalletTransferResponse | null>(
        null,
    );

    const isSourceLocked = !!defaultSourceWalletId;
    const sourceWallet = wallets.find((w) => w.id === sourceWalletCode) ?? null;
    const destinationWallet = wallets.find((w) => w.id === destinationWalletCode) ?? null;
    // A wallet can't be transferred into itself — filter it out of the destination list.
    const destinationOptions = wallets.filter((w) => w.id !== sourceWalletCode);
    const amountNumber = Number(amount.replace(/,/g, '')) || 0;

    const reset = useCallback(() => {
        setStep(1);
        setSourceWalletCode(defaultSourceWalletId ?? null);
        setSourceDropdownOpen(false);
        setDestinationWalletCode(null);
        setDestinationDropdownOpen(false);
        setAmount('');
        setPin('');
        setSubmitting(false);
        setTransferDetails(null);
        setSuccessDetails(null);
    }, [defaultSourceWalletId]);

    const handleClose = useCallback(() => {
        onClose();
        reset();
    }, [onClose, reset]);

    useLayoutEffect(() => {
        if (isOpen) {
            reset();
        }
    }, [isOpen, reset]);

    // If the user picks a destination that matches the (newly changed)
    // source wallet, clear it so they can't transfer a wallet into itself.
    const handleSourceSelect = (id: number) => {
        setSourceWalletCode(id);
        setSourceDropdownOpen(false);
        if (destinationWalletCode === id) {
            setDestinationWalletCode(null);
        }
    };

    const canContinueStep1 =
        !!sourceWalletCode &&
        !!destinationWalletCode &&
        sourceWalletCode !== destinationWalletCode &&
        amountNumber > 0;

    const handleContinueToConfirm = async () => {
        if (!sourceWallet || !destinationWallet) return;
        setSubmitting(true);
        try {
            const res = await mockWalletTransferApis.initiateTransfer({
                sourceWalletCode: sourceWallet.id,
                destinationWalletCode: destinationWallet.id,
                amount: amountNumber,
            });
            setTransferDetails(res);
            setStep(2);
        } catch (error) {
            console.error('Initiate wallet transfer error:', error);
            toast.error('Failed to start the transfer. Please try again.');
        } finally {
            setSubmitting(false);
        }
    };

    const handleConfirmTransfer = () => {
        setStep(3);
    };

    const handlePinConfirm = async () => {
        if (!transferDetails || !sourceWallet || !destinationWallet) return;
        setSubmitting(true);
        try {
            const res = await mockWalletTransferApis.confirmTransfer({
                reference: transferDetails.reference,
                pin,
                amount: amountNumber,
                sourceCurrentBalance: sourceWallet.walletBalance ?? 0,
                destinationCurrentBalance: destinationWallet.walletBalance ?? 0,
            });
            setSuccessDetails(res);
            setStep(4);
        } catch (error) {
            console.error('Confirm wallet transfer error:', error);
            toast.error('Incorrect PIN. Please try again.');
        } finally {
            setSubmitting(false);
        }
    };

    const handleViewReceipt = () => {
        if (!successDetails) return;
        reset();
        if (onViewReceipt) {
            onViewReceipt(successDetails.referenceId);
        } else {
            // TODO(api): point this at the real receipt route once it exists.
            void navigate(`/agents/wallet/receipt/${encodeURIComponent(successDetails.referenceId)}`);
        }
    };

    const goBackToWallet = () => {
        reset();
        void onSuccess();
    };

    return (
        <>
            <Modal isOpen={isOpen && step !== 4} onClose={handleClose}>
                <div className="p-4">
                    {step === 1 && (
                        <>
                            <div className="flex flex-col items-center py-6 gap-1">
                                <div className="p-1 bg-[#22FFB90D] rounded-2xl mb-2">
                                    <div className="p-3 bg-white border-[1.3px] border-[#008F62] rounded-2xl drop-shadow-[0px_1px_4px_2px_rgba(0,0,0,0.02)]">
                                        <Arrow_Data_Transfer_Horizontal_Icon color="#059669" className="w-6 h-6" />
                                    </div>
                                </div>
                                <h2 className="text-[#1e1e1e] text-[18px] font-semibold">Transfer Between Wallets</h2>
                                <p className="text-[#686868] text-[13px] mt-1 mb-4 text-center">
                                    Transfer money from one wallet to another instantly
                                </p>
                            </div>
                            <div className="space-y-4 bg-[#FCFCFC] -mx-4 p-4">
                                <div>
                                    <label className="block text-[#686868] text-[13px] font-medium mb-2">
                                        Source Wallet
                                    </label>
                                    <div className="relative">
                                        <button
                                            type="button"
                                            onClick={() => !isSourceLocked && setSourceDropdownOpen((open) => !open)}
                                            disabled={isSourceLocked}
                                            className="w-full flex items-center justify-between px-4 py-3 border border-[#e4e4e6] rounded-[12px] text-left text-[13px] text-[#1e1e1e] bg-white disabled:bg-[#f7f7f8] disabled:cursor-not-allowed"
                                            aria-haspopup="listbox"
                                            aria-expanded={sourceDropdownOpen}
                                        >
                                            <span className={sourceWallet ? 'text-[#1E1E1E]' : 'text-[#B9B9B9]'}>{sourceWallet ? sourceWallet.providerName : 'Select'}</span>
                                            {!isSourceLocked && <ChevronDown className="w-4 h-4 text-[#686868]" />}
                                        </button>
                                        {sourceDropdownOpen && !isSourceLocked && (
                                            <ul
                                                className="absolute z-10 mt-1 w-full border border-[#e4e4e6] rounded-[12px] bg-white shadow-lg max-h-48 overflow-auto"
                                                role="listbox"
                                            >
                                                {wallets.map((opt) => (
                                                    <li
                                                        key={opt.id}
                                                        role="option"
                                                        aria-selected={sourceWalletCode === opt.id}
                                                        onClick={() => handleSourceSelect(opt.id)}
                                                        className="px-4 py-3 text-[13px] text-[#1e1e1e] hover:bg-[#f1f1f3] cursor-pointer"
                                                    >
                                                        {opt.providerName}
                                                    </li>
                                                ))}
                                            </ul>
                                        )}
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-[#686868] text-[13px] font-medium mb-2">
                                        Destination Wallet
                                    </label>
                                    <div className="relative">
                                        <button
                                            type="button"
                                            onClick={() => setDestinationDropdownOpen((open) => !open)}
                                            disabled={!sourceWalletCode}
                                            className="w-full flex items-center justify-between px-4 py-3 border border-[#e4e4e6] rounded-[12px] text-left text-[13px] text-[#1e1e1e] bg-white disabled:bg-[#f7f7f8] disabled:cursor-not-allowed"
                                            aria-haspopup="listbox"
                                            aria-expanded={destinationDropdownOpen}
                                        >
                                            <span className={destinationWallet ? 'text-[#1E1E1E]' : 'text-[#B9B9B9]'}>{destinationWallet ? destinationWallet.providerName : 'Select'}</span>
                                            <ChevronDown className="w-4 h-4 text-[#686868]" />
                                        </button>
                                        {destinationDropdownOpen && (
                                            <ul
                                                className="absolute z-10 mt-1 w-full border border-[#e4e4e6] rounded-[12px] bg-white shadow-lg max-h-48 overflow-auto"
                                                role="listbox"
                                            >
                                                {destinationOptions.map((opt) => (
                                                    <li
                                                        key={opt.id}
                                                        role="option"
                                                        aria-selected={destinationWalletCode === opt.id}
                                                        onClick={() => {
                                                            setDestinationWalletCode(opt.id);
                                                            setDestinationDropdownOpen(false);
                                                        }}
                                                        className="px-4 py-3 text-[13px] text-[#1e1e1e] hover:bg-[#f1f1f3] cursor-pointer"
                                                    >
                                                        {opt.providerName}
                                                    </li>
                                                ))}
                                            </ul>
                                        )}
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-[#686868] text-[13px] font-medium mb-2">
                                        Transfer Amount
                                    </label>
                                    <input
                                        type="text"
                                        inputMode="decimal"
                                        value={amount}
                                        onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ''))}
                                        placeholder="₦0.00"
                                        className="w-full px-4 py-3 border border-[#e4e4e6] rounded-[12px] text-[13px] text-[#1e1e1e] outline-none focus:border-[#059669] focus:ring-1 focus:ring-[#059669]"
                                        aria-label="Transfer amount"
                                    />
                                </div>
                            </div>
                            <div className="flex gap-2 mt-6">
                                <button
                                    type="button"
                                    onClick={handleClose}
                                    className="flex-1 px-4 py-3 border border-[#e4e4e6] rounded-[16px] text-[#686868] text-[14px] font-medium"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    onClick={() => void handleContinueToConfirm()}
                                    disabled={!canContinueStep1 || submitting}
                                    className="flex-1 px-4 py-3 bg-[#059669] text-white rounded-[16px] text-[14px] font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    {submitting ? 'Processing…' : 'Continue'}
                                </button>
                            </div>
                        </>
                    )}

                    {step === 2 && transferDetails && (
                        <>
                            <div className="flex flex-col items-center py-6 gap-1">
                                <div className="p-1 bg-[#22FFB90D] rounded-2xl mb-2">
                                    <div className="p-3 bg-white border-[1.3px] border-[#008F62] rounded-2xl drop-shadow-[0px_1px_4px_2px_rgba(0,0,0,0.02)]">
                                        <Arrow_Data_Transfer_Horizontal_Icon color="#059669" className="w-6 h-6" />
                                    </div>
                                </div>
                                <h2 className="text-[#1e1e1e] text-[18px] font-semibold">Confirm Transfer</h2>
                                <p className="text-[#686868] text-[13px] mt-1 mb-4 text-center">
                                    Please review the details carefully
                                </p>
                            </div>
                            <div className="bg-[#FCFCFC] -mx-4 p-4">
                                <div className="p-4 border border-[#e4e4e6] rounded-[12px] bg-[#fafafa] space-y-3">
                                    <div className="flex justify-between text-[13px]">
                                        <span className="text-[#686868]">From</span>
                                        <span className="text-[#1e1e1e] font-medium">{sourceWallet?.providerName}</span>
                                    </div>
                                    <div className="flex justify-between text-[13px]">
                                        <span className="text-[#686868]">To</span>
                                        <span className="text-[#1e1e1e] font-medium">{destinationWallet?.providerName}</span>
                                    </div>
                                    <div className="flex justify-between text-[13px]">
                                        <span className="text-[#686868]">Amount</span>
                                        <span className="text-[#1e1e1e] font-medium">{formatCurrency(amountNumber)}</span>
                                    </div>
                                    <div className="flex justify-between text-[13px]">
                                        <span className="text-[#686868]">Transfer Fee</span>
                                        <span className="text-[#1e1e1e] font-medium">
                                            {formatCurrency(transferDetails.transferFee)}
                                        </span>
                                    </div>
                                    <div className="flex justify-between text-[13px] pt-2 border-t border-[#e4e4e6]">
                                        <span className="text-[#686868]">Total Debit</span>
                                        <span className="text-[#1e1e1e] font-semibold">
                                            {formatCurrency(transferDetails.totalDebit)}
                                        </span>
                                    </div>
                                </div>
                            </div>
                            <div className="flex gap-2 mt-6">
                                <button
                                    type="button"
                                    onClick={handleClose}
                                    className="flex-1 px-4 py-3 border border-[#e4e4e6] rounded-[16px] text-[#686868] text-[14px] font-medium"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    onClick={handleConfirmTransfer}
                                    className="flex-1 px-4 py-3 bg-[#059669] text-white rounded-[16px] text-[14px] font-medium"
                                >
                                    Continue
                                </button>
                            </div>
                        </>
                    )}

                    {step === 3 && (
                        <>
                            <div className="flex flex-col items-center py-6 gap-1">
                                <div className="p-1 bg-[#22FFB90D] rounded-2xl mb-2">
                                    <div className="p-3 bg-white border-[1.3px] border-[#008F62] rounded-2xl drop-shadow-[0px_1px_4px_2px_rgba(0,0,0,0.02)]">
                                        <Lock className="w-6 h-6 text-[#059669]" />
                                    </div>
                                </div>
                                <h2 className="text-[#1e1e1e] text-[18px] font-semibold">Enter Transaction PIN</h2>
                            </div>
                            <div className="bg-[#FCFCFC] -mx-4 p-4">
                                <label className="block text-[#686868] text-[13px] font-medium mb-2">
                                    Enter 4 digit PIN
                                </label>
                                <input
                                    type="password"
                                    inputMode="numeric"
                                    autoComplete="off"
                                    value={pin}
                                    onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                                    placeholder="Enter PIN"
                                    className="w-full px-4 py-3 border border-[#e4e4e6] rounded-[12px] text-[13px] text-[#1e1e1e] outline-none focus:border-[#059669] focus:ring-1 focus:ring-[#059669] tracking-[6px]"
                                    aria-label="Transaction PIN"
                                />
                            </div>
                            <div className="flex gap-2 mt-6">
                                <button
                                    type="button"
                                    onClick={handleClose}
                                    className="flex-1 px-4 py-3 border border-[#e4e4e6] rounded-[16px] text-[#686868] text-[14px] font-medium"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    onClick={() => void handlePinConfirm()}
                                    disabled={pin.length !== 4 || submitting}
                                    className="flex-1 px-4 py-3 bg-[#059669] text-white rounded-[16px] text-[14px] font-medium disabled:opacity-50"
                                >
                                    {submitting ? 'Confirming…' : 'Confirm'}
                                </button>
                            </div>
                        </>
                    )}
                </div>
            </Modal>

            <Modal width="539px" isOpen={isOpen && step === 4} onClose={goBackToWallet}>
                <div
                    className="flex flex-col overflow-hidden rounded-[16px] bg-white mt-6"
                    role="status"
                    aria-live="polite"
                >
                    <div className="relative border-b border-[#efeff3] bg-white px-4 pb-8 pt-10">
                        <div className="flex flex-col items-center gap-6 text-center">
                            <div
                                className="flex size-[55px] shrink-0 items-center justify-center rounded-[16px] border-[1.3px] border-[#008f62] bg-white shadow-[0px_0px_4px_0px_rgba(0,0,0,0.1),0px_0px_0px_7.532px_rgba(34,255,185,0.05)]"
                                aria-hidden
                            >
                                <Check_Circle_Icon className="size-6 text-[#008f62]" />
                            </div>
                            <div className="flex w-full flex-col gap-2">
                                <h2 className="text-[16px] font-semibold leading-[1.2] text-[#1e1e1e]">
                                    Transfer Successful
                                </h2>
                                <p className="text-[13px] font-normal leading-[1.2] text-[#686868]">
                                    {formatCurrency(amountNumber)} has been moved to your{' '}
                                    {destinationWallet?.providerName ?? 'destination'} wallet.
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="bg-[#fcfcfc] p-4">
                        <div className="rounded-[16px] border border-[#efeff3] bg-white p-4">
                            <div className="flex flex-col gap-4 text-[13px] leading-[1.2]">
                                <div className="flex w-full items-center justify-between gap-3">
                                    <span className="shrink-0 text-[#686868]">{sourceWallet?.providerName}</span>
                                    <span className="min-w-0 text-right font-normal text-[#1e1e1e]">
                                        {successDetails ? formatCurrency(successDetails.updatedSourceBalance) : '—'}
                                    </span>
                                </div>
                                <div className="flex w-full items-center justify-between gap-3">
                                    <span className="shrink-0 text-[#686868]">{destinationWallet?.providerName}</span>
                                    <span className="min-w-0 text-right font-normal text-[#1e1e1e]">
                                        {successDetails
                                            ? formatCurrency(successDetails.updatedDestinationBalance)
                                            : '—'}
                                    </span>
                                </div>
                                <div className="flex w-full items-center justify-between gap-3">
                                    <span className="shrink-0 text-[#686868]">Reference ID</span>
                                    <span className="min-w-0 text-right font-normal text-[#1e1e1e]">
                                        {successDetails?.referenceId ?? '—'}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="flex gap-2 border-t border-[#efeff3] bg-white p-4">
                        <button
                            type="button"
                            onClick={goBackToWallet}
                            className="flex h-10 flex-1 items-center justify-center rounded-[16px] border border-[#e8e8e8] bg-white px-4 py-2 text-[14px] font-medium leading-[1.2] text-[#414141] shadow-[0px_1px_2px_0px_rgba(16,24,40,0.05)]"
                        >
                            Cancel
                        </button>
                        <button
                            type="button"
                            onClick={handleViewReceipt}
                            className="flex flex-1 items-center justify-center gap-2 rounded-[16px] border border-white bg-[#059669] px-4 py-2.5 text-[14px] font-medium leading-[1.2] text-white shadow-[0px_1px_2px_0px_rgba(12,156,111,0.48),0px_0px_0px_1px_#10d194]"
                        >
                            View Receipt
                        </button>
                    </div>
                </div>
            </Modal>
        </>
    );
};

export default WalletTransferModal;