/* eslint-disable @typescript-eslint/no-unnecessary-condition */
/* eslint-disable jsx-a11y/click-events-have-key-events */

import { ChevronDown, Lock, Upload } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';

import { Check_Circle_Icon } from '@/components/iconSvgs';
import Modal from '@/components/ui/modal';
import { Bank } from '@/services/admin/agents/types';
import { AgentWalletListItem } from '@/services/agent/type';
import { sharedApis } from '@/services/shared';
import { selectUser } from '@/states/slices/authReducer';
import { selectBusinessCode } from '@/states/slices/businessReducer';
import { formatCurrency } from '@/utils/currency';

/* ------------------------------------------------------------------ */
/*  Helpers & Formatting                                              */
/* ------------------------------------------------------------------ */

// Calculate display fee client-side (or default to 0 if bank handles it backend-side)
function computeTransferFee(amount: number): number {
    if (!amount || amount <= 0) return 0;
    // return Math.min(100, Math.max(25, Math.round(amount * 0.0033)));
    return 100; //!TODO: confirm where fee should come from.
}

/* ------------------------------------------------------------------ */
/*  Component Types                                                  */
/* ------------------------------------------------------------------ */

interface BankTransferModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
    /** Wallets the user can transfer from. */
    wallets: AgentWalletListItem[];
    /** Preselect (and lock) a specific wallet. */
    defaultWalletId?: number;
    /** Called with the transfer reference when the user taps "View Receipt". */
    onViewReceipt?: (referenceId: string) => void;
}

interface TransferSummary {
    walletId: number;
    walletName: string;
    bankCode: string;
    bankName: string;
    accountNumber: string;
    accountName: string;
    amount: number;
    transferFee: number;
    totalDebit: number;
    updatedBalance?: number;
    referenceId?: string;
}

export const BankTransferModal = ({
    isOpen,
    onClose,
    onSuccess,
    wallets,
    defaultWalletId,
    onViewReceipt,
}: BankTransferModalProps) => {
    const navigate = useNavigate();
    const businessCode = useSelector(selectBusinessCode) ?? (import.meta.env.VITE_BSCD as string | undefined) ?? '';

    const [step, setStep] = useState(1);
    const [walletCode, setWalletCode] = useState<number | null>(defaultWalletId ?? null);
    const [walletDropdownOpen, setWalletDropdownOpen] = useState(false);
    const [banks, setBanks] = useState<Bank[]>([
        { id: 0, bankcode: '000', bankname: 'Loading...', cbn: '000', is_active: false, supports_readycash_ussd_funding: false },
    ]);
    const [bankCode, setBankCode] = useState<string | null>(null);
    const [bankDropdownOpen, setBankDropdownOpen] = useState(false);
    const [accountNumber, setAccountNumber] = useState('');
    const [accountName, setAccountName] = useState<string | null>(null);
    const [resolvingAccount, setResolvingAccount] = useState(false);
    const [amount, setAmount] = useState('');
    const [pin, setPin] = useState('');
    const [submitting, setSubmitting] = useState(false);

    // Transfer state holding data for step 2 (Review) and step 4 (Success result)
    const [transferSummary, setTransferSummary] = useState<TransferSummary | null>(null);
    const [transactionRef, setTransactionRef] = useState<string>('');

    const isWalletLocked = !!defaultWalletId;
    const selectedWallet = wallets.find((w) => w.id === walletCode) ?? null;
    const selectedBank = banks.find((b) => b.bankcode === bankCode) ?? null;
    const amountNumber = Number(amount.replace(/,/g, '')) || 0;

    const user = useSelector(selectUser);
    const userId = user?.id ?? '';
    

    const fetchBanks = useCallback(async () => {
        try {
            const body = await sharedApis.getBanks({ businessCode: businessCode });
            const raw = body.data;
            const list = Array.isArray(raw) ? raw : [];
            setBanks(list);
        } catch (error) {
            console.error('Error fetching banks:', error);
            toast.error('Failed to load banks');
            setBanks([]);
        }
    }, [businessCode]);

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
        setTransferSummary(null);
        setTransactionRef('');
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

    // NUBAN Account Resolution
    useEffect(() => {
        setAccountName(null);
        if (!bankCode || accountNumber.length !== 10) return;

        let cancelled = false;
        setResolvingAccount(true);

        sharedApis
            .nameEnquiry({ accountNumber, bankCode, businessCode: businessCode })
            .then((res) => {
                if (!cancelled) {
                const resolvedName = res?.data?.data?.accountName || '';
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
    }, [bankCode, accountNumber, businessCode]);

    const canContinueStep1 = !!walletCode && !!bankCode && !!accountName && amountNumber > 0;

    // STEP 1 -> STEP 2: Transition to Confirmation Screen
    const handleContinueToConfirm = () => {
        if (!selectedWallet || !selectedBank || !accountName) return;

        const fee = computeTransferFee(amountNumber);
        
        setTransferSummary({
            walletId: selectedWallet.id,
            walletName: selectedWallet.walletNumber || 'Wallet',
            bankCode: selectedBank.bankcode,
            bankName: selectedBank.bankname,
            accountNumber,
            accountName,
            amount: amountNumber,
            transferFee: fee,
            totalDebit: amountNumber + fee,
        });

        setStep(2);
    };

    // STEP 2 -> STEP 3: Go to PIN Entry
    const handleConfirmTransfer = () => {
        setStep(3);
    };

    // STEP 3 -> STEP 4: Submit the actual wallet withdrawal call
    const handlePinConfirm = async () => {
        if (!transferSummary || !selectedWallet) return;
        
        if (pin.length < 4) {
            toast.error('Please enter a valid PIN');
            return;
        }

        setSubmitting(true);
        try {
            const response = await sharedApis.walletWithdraw(
                {
                    businessCode: businessCode,
                    UserId: userId,
                },
                {
                    UserWalletId: String(selectedWallet.id),
                    Amount: transferSummary.amount,
                    WalletProviderCode: transferSummary.bankCode,
                    Description: `Transfer to ${transferSummary.accountName}`,
                    RecipientAccount: transferSummary.accountNumber,
                    RecipientName: transferSummary.accountName,
                    TransactionPin: pin,
                }
            );

            if (response && !response.data.isSuccess) {
                toast.error(response.data.message);
                return;
            }

            // Extract transaction reference and updated balance from response
            const resData = response?.data.data;
            const refId = resData?.reference ?? resData?.transactionId ?? `TRX-${Date.now()}`;
            
            // Calculate new balance based on API return value, falling back to local calculation
            const newBalance = resData?.updatedBalance ?? (selectedWallet.walletBalance - transferSummary.totalDebit);

            setTransactionRef(refId);

            // Update transferSummary state with the new balance and reference ID
            setTransferSummary((prev) => 
                prev 
                    ? {
                        ...prev,
                        referenceId: refId,
                        updatedBalance: newBalance,
                    }
                    : null
            );

            toast.success('Transfer successful!');
            setStep(4);
        } catch (error: any) {
            console.error('Withdrawal error:', error);
            const errorMessage = error?.response?.data?.message || error?.message || 'Transfer failed. Check your PIN or balance.';
            toast.error(errorMessage);
        } finally {
            setSubmitting(false);
        }
    };

    const handleViewReceipt = () => {
        if (!transactionRef) return;
            reset();
        if (onViewReceipt) {
            onViewReceipt(transactionRef);
        } else {
            // replace with receipt modal or download function
            void navigate(`/agents/wallet/receipt/${encodeURIComponent(transactionRef)}`);
        }
    };

    const goBackToWallet = () => {
        reset();
        onSuccess();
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
                            <label id="wallet-label" className="block text-[#686868] text-[13px] font-medium mb-2">Choose Wallet</label>
                            <div className="relative">
                                <button
                                    type="button"
                                    onClick={() => !isWalletLocked && setWalletDropdownOpen((open) => !open)}
                                    disabled={isWalletLocked}
                                    className="w-full flex items-center justify-between px-4 py-3 border border-[#e4e4e6] rounded-[12px] text-left text-[13px] text-[#1e1e1e] bg-white disabled:bg-[#f7f7f8] disabled:cursor-not-allowed"
                                    aria-haspopup="listbox"
                                    aria-expanded={walletDropdownOpen}
                                    aria-labelledby="wallet-label"
                                >
                                    <span className={selectedWallet ? 'text-[#1E1E1E]' : 'text-[#B9B9B9]'}>{selectedWallet ? selectedWallet.providerName : 'Select'}</span>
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
                            <label id="bank-label" className="block text-[#686868] text-[13px] font-medium mb-2">Bank Name</label>
                            <div className="relative">
                                <button
                                    type="button"
                                    onClick={() => setBankDropdownOpen((open) => !open)}
                                    className="w-full flex items-center justify-between px-4 py-3 border border-[#e4e4e6] rounded-[12px] text-left text-[13px] text-[#1e1e1e] bg-white"
                                    aria-haspopup="listbox"
                                    aria-expanded={bankDropdownOpen}
                                    aria-labelledby="bank-label"
                                >
                                    <span className={selectedBank ? 'text-[#1E1E1E]' : 'text-[#B9B9B9]'}>
                                    {selectedBank ? selectedBank.bankname : 'Select'}
                                    </span>
                                    <ChevronDown className="w-4 h-4 text-[#686868]" />
                                </button>
                                {bankDropdownOpen && (
                                    <ul
                                    className="absolute z-10 mt-1 w-full border border-[#e4e4e6] rounded-[12px] bg-white shadow-lg max-h-48 overflow-auto"
                                    role="listbox"
                                    >
                                        {banks.map((opt) => {
                                            const isDisabled = opt.bankcode === '000';

                                            return (
                                            <li
                                                key={opt.bankcode}
                                                role="option"
                                                aria-selected={bankCode === opt.bankcode}
                                                aria-disabled={isDisabled}
                                                onClick={() => {
                                                if (isDisabled) return;
                                                    setBankCode(opt.bankcode);
                                                    setBankDropdownOpen(false);
                                                }}
                                                className={`px-4 py-3 text-[13px] ${
                                                    isDisabled
                                                        ? 'opacity-50 cursor-not-allowed bg-gray-50 text-[#8e8e8e]'
                                                        : 'text-[#1e1e1e] hover:bg-[#f1f1f3] cursor-pointer'
                                                }`}
                                            >
                                                {opt.bankname}
                                            </li>
                                            );
                                        })}
                                    </ul>
                                )}
                            </div>
                        </div>

                        <div>
                            <label htmlFor="accountNumber" className="block text-[#686868] text-[13px] font-medium mb-2">Account Number</label>
                            <input
                                id="accountNumber"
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
                            <label htmlFor="transferAmount" className="block text-[#686868] text-[13px] font-medium mb-2">Transfer Amount</label>
                            <input
                                id="transferAmount"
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
                            onClick={ handleContinueToConfirm }
                            disabled={!canContinueStep1 || submitting}
                            className="flex-1 px-4 py-3 bg-[#059669] text-white rounded-[16px] text-[14px] font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {submitting ? 'Processing…' : 'Continue'}
                        </button>
                    </div>
                </>
            )}

            {step === 2 && transferSummary && (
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
                                <span className="text-[#1e1e1e] font-medium">{formatCurrency(transferSummary.transferFee)}</span>
                            </div>
                            <div className="flex justify-between text-[13px] pt-2 border-t border-[#e4e4e6]">
                                <span className="text-[#686868]">Total Debit</span>
                                <span className="text-[#1e1e1e] font-semibold">{formatCurrency(transferSummary.totalDebit)}</span>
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
                        <label htmlFor="transactionPin" className="block text-[#686868] text-[13px] font-medium mb-2">Enter 4 digit PIN</label>
                        <input
                            id="transactionPin"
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
                                    {transferSummary ? transferSummary.updatedBalance && formatCurrency(transferSummary.updatedBalance) : '—'}
                                </span>
                            </div>
                            <div className="flex w-full items-center justify-between gap-3">
                                <span className="shrink-0 text-[#686868]">Reference ID</span>
                                <span className="min-w-0 text-right font-normal text-[#1e1e1e]">
                                    {transferSummary ? transferSummary.referenceId ?? '—' : '—'}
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