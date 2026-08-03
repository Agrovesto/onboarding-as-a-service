/* eslint-disable @typescript-eslint/no-unnecessary-condition */
/* eslint-disable jsx-a11y/click-events-have-key-events */

import {ChevronDown, Lock, Upload } from 'lucide-react';
import { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';

import {Check_Circle_Icon} from '@/components/iconSvgs';
import Modal from '@/components/ui/modal';
import { Bank } from '@/services/admin/agents/types';
import { AgentWalletListItem } from '@/services/agent/type';
import { sharedApis } from '@/services/shared';
import { selectBusinessCode } from '@/states/slices/businessReducer';

/* ------------------------------------------------------------------ */
/*  Types                                                               */
/* ------------------------------------------------------------------ */

/**
 * Minimal shape this modal needs to know about a wallet. Map your real
 * wallet list into this shape when passing it in as the `wallets` prop.
 */
export interface TransferWalletOption {
    code: string;
    name: string;
    /** Current balance, used to compute the simulated updated balance after transfer. */
    balance?: number;
}

export interface BankOption {
    code: string;
    name: string;
}

interface ResolveAccountPayload {
    bankCode: string;
    accountNumber: string;
}

interface ResolveAccountResponse {
    accountName: string;
}

interface InitiateTransferPayload {
    walletCode: number;
    bankCode: string;
    accountNumber: string;
    accountName: string;
    amount: number;
}

interface InitiateTransferResponse {
    reference: string;
    transferFee: number;
    totalDebit: number;
}

interface ConfirmTransferPayload {
    reference: string;
    pin: string;
    amount: number;
    currentBalance: number;
}

interface ConfirmTransferResponse {
    updatedBalance: number;
    referenceId: string;
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Mock fee calculation — replace once the backend returns an authoritative fee.
function computeTransferFee(amount: number): number {
    if (!amount || amount <= 0) return 0;
    return Math.min(100, Math.max(25, Math.round(amount * 0.0033)));
}

// A handful of names to rotate through so the mock feels alive.
const mockNames = ['John Adewale', 'Amaka Obi', 'Musa Ibrahim', 'Grace Okafor', 'Tunde Bakare'];

const mockBankTransferApis = {
    resolveAccountName: async (payload: ResolveAccountPayload): Promise<ResolveAccountResponse> => {
        await wait(700);
        if (payload.accountNumber.length !== 10) {
            throw new Error('Invalid account number');
        }
        const index = Number(payload.accountNumber.slice(-1)) % mockNames.length;
        return { accountName: mockNames[index] };
    },

    initiateTransfer: async (payload: InitiateTransferPayload): Promise<InitiateTransferResponse> => {
        await wait(900);
        const transferFee = computeTransferFee(payload.amount);
        return {
            reference: `TRF-${Date.now()}`,
            transferFee,
            totalDebit: payload.amount + transferFee,
        };
    },

    confirmTransfer: async (payload: ConfirmTransferPayload): Promise<ConfirmTransferResponse> => {
        await wait(1200);
        // Simulated PIN check — replace with the real validation response.
        if (payload.pin.length !== 4) {
        throw new Error('Incorrect transaction PIN');
        }
        return {
            updatedBalance: payload.currentBalance - payload.amount - computeTransferFee(payload.amount),
            referenceId: `TRX ${payload.reference.slice(-8)}`,
        };
    },
};

//  Local mock data & helpers
// -----------------------------------------------------------------

//  TODO(api): replace with the real bank list endpoint when available.
const mockBanks: BankOption[] = [
    { code: 'GTB', name: 'GT Bank' },
    { code: 'ACCESS', name: 'Access Bank' },
    { code: 'ZENITH', name: 'Zenith Bank' },
    { code: 'UBA', name: 'UBA' },
    { code: 'FIRSTBANK', name: 'First Bank' },
    { code: 'WEMA', name: 'Wema Bank' },
];


const formatCurrency = (value: number): string =>
    `₦${value.toLocaleString('en-NG', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;

/* ------------------------------------------------------------------ */
/*  Component                                                            */
/* ------------------------------------------------------------------ */

interface BankTransferModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
    /** Wallets the user can transfer from. */
    wallets: AgentWalletListItem[];
    /**
     * Preselect (and lock) a specific wallet — pass this when opening the
     * modal from within a specific wallet's own page/card so the user can't
     * change which wallet the transfer is debited from.
     */
    defaultWalletId?: number;
    /** Called with the transfer reference when the user taps "View Receipt". */
    onViewReceipt?: (referenceId: string) => void;
}

const BankTransferModal = ({
    isOpen,
    onClose,
    onSuccess,
    wallets,
    defaultWalletId,
    onViewReceipt,
}: BankTransferModalProps) => {
    const navigate = useNavigate();
    const businessCode = useSelector(selectBusinessCode);

    const [step, setStep] = useState(1);
    const [walletCode, setWalletCode] = useState<number | null>(defaultWalletId ?? null);
    const [walletDropdownOpen, setWalletDropdownOpen] = useState(false);
    const [banks, setBanks] = useState<Bank[]>([]);
    const [bankCode, setBankCode] = useState<string | null>(null);
    const [bankDropdownOpen, setBankDropdownOpen] = useState(false);
    const [accountNumber, setAccountNumber] = useState('');
    const [accountName, setAccountName] = useState<string | null>(null);
    const [resolvingAccount, setResolvingAccount] = useState(false);
    const [amount, setAmount] = useState('');
    const [pin, setPin] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [transferDetails, setTransferDetails] = useState<InitiateTransferResponse | null>(null);
    const [successDetails, setSuccessDetails] = useState<ConfirmTransferResponse | null>(null);

    const isWalletLocked = !!defaultWalletId;
    const selectedWallet = wallets.find((w) => w.id === walletCode) ?? null;
    const selectedBank = banks.find((b) => b.bankcode === bankCode) ?? null;
    const amountNumber = Number(amount.replace(/,/g, '')) || 0;

    const bizCode = businessCode ?? (import.meta.env.VITE_BSCD as string | undefined) ?? '';

    const fetchBanks = useCallback(async () => {
        try {
            const body = (await sharedApis.getBanks(bizCode));
            // console.log('Fetched banks:', body);
            const raw = body.data;
            const list = Array.isArray(raw) ? raw : [];
            setBanks(list);
        } catch (error) {
            console.error('Error fetching banks:', error);
            toast.error('Failed to load banks');
            setBanks([]);
        }
    }, [bizCode]);

    const reset = useCallback(() => {
        setStep(1);
        setWalletCode(defaultWalletId ?? null);
        setWalletDropdownOpen(false);
        setBankCode(null);
        setBankDropdownOpen(false);
        setAccountNumber('');
        setAccountName(null);
        setResolvingAccount(false);
        setAmount('');
        setPin('');
        setSubmitting(false);
        setTransferDetails(null);
        setSuccessDetails(null);
    }, [defaultWalletId]);

    const handleClose = useCallback(() => {
        onClose();
        reset();
    }, [onClose, reset]);

    useEffect(() => {
        if (isOpen) {
            void fetchBanks();
            reset();
        }
    }, [isOpen, reset, fetchBanks]);

    // Auto-resolve the account name once a bank is chosen and a 10-digit
    // account number has been entered — mirrors typical NUBAN-resolution UX.
    useEffect(() => {
        setAccountName(null);
        if (!bankCode || accountNumber.length !== 10) return;

        let cancelled = false;
        setResolvingAccount(true);

        sharedApis
            .nameEnquiry({ accountNumber, bankCode, businessCode: bizCode })
            .then((res) => {
            if (!cancelled) {
                // fix by getting resolve account response type
                const resolvedName = typeof res?.accountName === 'string' ? res.accountName : '';
                setAccountName(resolvedName);
            }
            })
            .catch(() => {
                if (!cancelled) toast.error("Couldn't resolve account number");
            })
            .finally(() => {
                if (!cancelled) setResolvingAccount(false);
            });

        return () => {
            cancelled = true;
        };
    }, [bankCode, accountNumber, bizCode]);



    const canContinueStep1 = !!walletCode && !!bankCode && !!accountName && amountNumber > 0;

    const handleContinueToConfirm = async () => {
        if (!selectedWallet || !selectedBank || !accountName) return;
        setSubmitting(true);
        try {
        const res = await mockBankTransferApis.initiateTransfer({
            walletCode: selectedWallet.id,
            bankCode: selectedBank.bankcode,
            accountNumber,
            accountName,
            amount: amountNumber,
        });
        setTransferDetails(res);
        setStep(2);
        } catch (error) {
        console.error('Initiate transfer error:', error);
        toast.error('Failed to start the transfer. Please try again.');
        } finally {
        setSubmitting(false);
        }
    };

    const handleConfirmTransfer = () => {
        setStep(3);
    };

    const handlePinConfirm = async () => {
        if (!transferDetails || !selectedWallet) return;
        setSubmitting(true);
        try {
        const res = await mockBankTransferApis.confirmTransfer({
            reference: transferDetails.reference,
            pin,
            amount: amountNumber,
            currentBalance: selectedWallet.walletBalance ?? 0,
        });
        setSuccessDetails(res);
        setStep(4);
        } catch (error) {
            console.error('Confirm transfer error:', error);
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
                                <Upload className="w-6 h-6 text-[#059669]" />
                            </div>
                        </div>
                        <h2 className="text-[#1e1e1e] text-[18px] font-semibold">Transfer to Bank</h2>
                        <p className="text-[#686868] text-[13px] mt-1 mb-4 text-center">
                            Send money directly from your wallet to any bank account
                        </p>
                    </div>
                    <div className="space-y-4 bg-[#FCFCFC] -mx-4 p-4">
                        <div>
                            <label className="block text-[#686868] text-[13px] font-medium mb-2">Choose Wallet</label>
                            <div className="relative">
                                <button
                                    type="button"
                                    onClick={() => !isWalletLocked && setWalletDropdownOpen((open) => !open)}
                                    disabled={isWalletLocked}
                                    className="w-full flex items-center justify-between px-4 py-3 border border-[#e4e4e6] rounded-[12px] text-left text-[13px] text-[#1e1e1e] bg-white disabled:bg-[#f7f7f8] disabled:cursor-not-allowed"
                                    aria-haspopup="listbox"
                                    aria-expanded={walletDropdownOpen}
                                >
                                    <span>{selectedWallet ? selectedWallet.providerName : 'Select'}</span>
                                    {!isWalletLocked && <ChevronDown className="w-4 h-4 text-[#686868]" />}
                                </button>
                                {walletDropdownOpen && !isWalletLocked && (
                                <ul
                                    className="absolute z-10 mt-1 w-full border border-[#e4e4e6] rounded-[12px] bg-white shadow-lg max-h-48 overflow-auto"
                                    role="listbox"
                                >
                                    {wallets.map((opt) => (
                                    <li
                                        key={opt.id}
                                        role="option"
                                        aria-selected={walletCode === opt.id}
                                        onClick={() => {
                                        setWalletCode(opt.id);
                                        setWalletDropdownOpen(false);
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
                        <label className="block text-[#686868] text-[13px] font-medium mb-2">Bank Name</label>
                        <div className="relative">
                            <button
                                type="button"
                                onClick={() => setBankDropdownOpen((open) => !open)}
                                className="w-full flex items-center justify-between px-4 py-3 border border-[#e4e4e6] rounded-[12px] text-left text-[13px] text-[#1e1e1e] bg-white"
                                aria-haspopup="listbox"
                                aria-expanded={bankDropdownOpen}
                            >
                                <span>{selectedBank ? selectedBank.bankname : 'Select'}</span>
                                <ChevronDown className="w-4 h-4 text-[#686868]" />
                            </button>
                            {bankDropdownOpen && (
                            <ul
                                className="absolute z-10 mt-1 w-full border border-[#e4e4e6] rounded-[12px] bg-white shadow-lg max-h-48 overflow-auto"
                                role="listbox"
                            >
                                {banks.map((opt) => (
                                <li
                                    key={opt.bankcode}
                                    role="option"
                                    aria-selected={bankCode === opt.bankcode}
                                    onClick={() => {
                                    setBankCode(opt.bankcode);
                                    setBankDropdownOpen(false);
                                    }}
                                    className="px-4 py-3 text-[13px] text-[#1e1e1e] hover:bg-[#f1f1f3] cursor-pointer"
                                >
                                    {opt.bankname}
                                </li>
                                ))}
                            </ul>
                            )}
                        </div>
                        </div>

                        <div>
                        <label className="block text-[#686868] text-[13px] font-medium mb-2">Account Number</label>
                        <input
                            type="text"
                            inputMode="numeric"
                            value={accountNumber}
                            onChange={(e) => setAccountNumber(e.target.value.replace(/\D/g, '').slice(0, 10))}
                            placeholder="Enter account number"
                            className="w-full px-4 py-3 border border-[#e4e4e6] rounded-[12px] text-[13px] text-[#1e1e1e] outline-none focus:border-[#059669] focus:ring-1 focus:ring-[#059669]"
                            aria-label="Account number"
                        />
                        </div>

                        {(resolvingAccount || accountName) && (
                        <div className="flex items-center justify-between px-4 py-3 rounded-[12px] bg-[#f1f1f3] text-[13px]">
                            <span className="text-[#686868]">Account Name</span>
                            <span className="text-[#1e1e1e] font-medium">
                            {resolvingAccount ? 'Resolving…' : accountName}
                            </span>
                        </div>
                        )}

                        <div>
                            <label className="block text-[#686868] text-[13px] font-medium mb-2">Transfer Amount</label>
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
                                <Upload className="w-6 h-6 text-[#059669]" />
                            </div>
                        </div>
                        <h2 className="text-[#1e1e1e] text-[18px] font-semibold">Confirm Transfer</h2>
                        <p className="text-[#686868] text-[13px] mt-1 mb-4 text-center">
                            Please review the details before proceeding
                        </p>
                    </div>
                    <div className="bg-[#FCFCFC] -mx-4 p-4">
                        <div className="p-4 border border-[#e4e4e6] rounded-[12px] bg-[#fafafa] space-y-3">
                            <div className="flex justify-between text-[13px]">
                                <span className="text-[#686868]">From</span>
                                <span className="text-[#1e1e1e] font-medium">{selectedWallet?.providerName}</span>
                            </div>
                            <div className="flex justify-between text-[13px]">
                                <span className="text-[#686868]">To</span>
                                <span className="text-[#1e1e1e] font-medium">{selectedBank?.bankname}</span>
                            </div>
                            <div className="flex justify-between text-[13px]">
                                <span className="text-[#686868]">Account Name</span>
                                <span className="text-[#1e1e1e] font-medium">{accountName}</span>
                            </div>
                            <div className="flex justify-between text-[13px]">
                                <span className="text-[#686868]">Account Number</span>
                                <span className="text-[#1e1e1e] font-medium">{accountNumber}</span>
                            </div>
                            <div className="flex justify-between text-[13px]">
                                <span className="text-[#686868]">Amount</span>
                                <span className="text-[#1e1e1e] font-medium">{formatCurrency(amountNumber)}</span>
                            </div>
                            <div className="flex justify-between text-[13px]">
                                <span className="text-[#686868]">Transfer Fee</span>
                                <span className="text-[#1e1e1e] font-medium">{formatCurrency(transferDetails.transferFee)}</span>
                            </div>
                            <div className="flex justify-between text-[13px] pt-2 border-t border-[#e4e4e6]">
                                <span className="text-[#686868]">Total Debit</span>
                                <span className="text-[#1e1e1e] font-semibold">{formatCurrency(transferDetails.totalDebit)}</span>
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
                        <label className="block text-[#686868] text-[13px] font-medium mb-2">Enter 4 digit PIN</label>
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
                className="flex flex-col overflow-hidden rounded-[16px]  bg-white mt-6"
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
                            <h2 className="text-[16px] font-semibold leading-[1.2] text-[#1e1e1e]">Transfer Successful</h2>
                            <p className="text-[13px] font-normal leading-[1.2] text-[#686868]">
                            {formatCurrency(amountNumber)} has been sent to {accountName ?? 'the recipient'}
                            </p>
                        </div>
                    </div>
                </div>

                <div className="bg-[#fcfcfc] p-4">
                    <div className="rounded-[16px] border border-[#efeff3] bg-white p-4">
                        <div className="flex flex-col gap-4 text-[13px] leading-[1.2]">
                            <div className="flex w-full items-center justify-between gap-3">
                                <span className="shrink-0 text-[#686868]">Updated Balance</span>
                                <span className="min-w-0 text-right font-normal text-[#1e1e1e]">
                                    {successDetails ? formatCurrency(successDetails.updatedBalance) : '—'}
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

export default BankTransferModal;