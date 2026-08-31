import { ChevronDown, Loader2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';

import { Check_Circle_Icon, Payments24dpIcon } from '@/components/iconSvgs';
import Modal from '@/components/ui/modal';
import { formatInputFinancingCurrency } from '@/features/shared/InputFinancing/utils/inputFinancingHelpers';
import { useAppSelector } from '@/hooks';
import { sharedApis } from '@/services/shared';
import { InputFinancingPaymentChannel } from '@/services/shared/type';
import type { WalletListItem } from '@/services/shared/type';
import { selectCurrentLoggedInUserRole, selectUser } from '@/states/slices/authReducer';
import { getApiErrorMessage } from '@/utils/getApiErrorMessage';

export type SelfPayMode = 'commitment' | 'repayment';

export interface SelfPayModalProps {
    isOpen: boolean;
    mode: SelfPayMode;
    businessCode: string | null;
    subscriptionId: number | null;
    /** Required by both endpoints — the subscriber this payment is recorded against. */
    subscriberUserId: string | null;
    subscriberName?: string;
    packageName?: string;
    suggestedAmount?: number;
    maxAmount?: number;
    onClose: () => void;
    onSuccess: () => void;
    onViewReceipt?: (referenceId: string) => void;
}

type Step = 1 | 2 | 3;

interface PaymentResult {
    referenceId: string;
    wallets: WalletListItem[];
}

const FIELD_SELECT_CLASS = 'w-full flex items-center justify-between px-4 py-3 border border-[#e4e4e6] rounded-[12px] text-left text-[13px] text-[#1e1e1e] bg-white disabled:bg-[#f7f7f8] disabled:cursor-not-allowed';

const FIELD_INPUT_CLASS = 'w-full px-4 py-3 border border-[#e4e4e6] rounded-[12px] text-[13px] text-[#1e1e1e] outline-none focus:border-[#059669] focus:ring-1 focus:ring-[#059669]';

/**
 * Resolves business code from props with the same env fallback used on farmer wallet screens.
 *
 * @param businessCode - Business code from Redux or parent props.
 * @returns Non-empty business code when available.
 */
const resolveBusinessCode = (businessCode: string | null | undefined): string =>
    businessCode?.trim() || import.meta.env.VITE_BSCD || '';

/**
 * Normalizes a subscription id from props into a positive finite number.
 *
 * @param subscriptionId - Subscription id from parent props.
 * @returns Valid subscription id, or null when missing/invalid.
 */
const resolveSubscriptionId = (subscriptionId: number | string | null | undefined): number | null => {
    if (subscriptionId == null || subscriptionId === '') return null;
    const normalized = typeof subscriptionId === 'number' ? subscriptionId : Number(subscriptionId);
    if (!Number.isFinite(normalized) || normalized <= 0) return null;
    return normalized;
};

const MODE_COPY: Record<
    SelfPayMode,
    { title: string; subtitle: string; successTitle: string; successMessage: (amount: string) => string }
> = {
    commitment: {
        title: 'Pay Commitment from Wallet',
        subtitle: 'Complete your commitment payment to move forward with your input package.',
        successTitle: 'Payment Successful',
        successMessage: () =>
            'Your commitment payment has been received and recorded successfully. You can now proceed to the next step in your input financing package.',
    },
    repayment: {
        title: 'Make Payment from Wallet',
        subtitle: 'Pay towards your input financing balance directly from your wallet.',
        successTitle: 'Repayment Successful',
        successMessage: (amount: string) => `${amount} has been moved from your wallet as your repayment.`,
    },
};

/**
 * Self-service payment modal: a farmer paying from their OWN wallet.
 * Same component drives both the commitment-payment and loan-repayment flows —
 * `mode` decides the copy, which endpoint is called, and the shape of the success screen.
 *
 * To collect a commitment/repayment on someone else's behalf (agent/org POV), use
 * `InitiateCommitmentPaymentModal` instead — that flow exposes a "Pay From" account
 * selector and doesn't require a transaction PIN.
 */
const SelfPayModal: React.FC<SelfPayModalProps> = ({
    isOpen,
    mode,
    businessCode,
    subscriptionId,
    subscriberName,
    subscriberUserId,
    packageName,
    suggestedAmount = 0,
    maxAmount,
    onClose,
    onSuccess,
    onViewReceipt,
}) => {
    const currentUser = useAppSelector(selectUser);
    const currentUserId = currentUser?.id ?? '';

    const resolvedBusinessCode = resolveBusinessCode(businessCode);
    const resolvedSubscriptionId = resolveSubscriptionId(subscriptionId);

    const [step, setStep] = useState<Step>(1);
    const [wallets, setWallets] = useState<WalletListItem[]>([]);
    const [walletsLoading, setWalletsLoading] = useState<boolean>(false);
    const [walletId, setWalletId] = useState<number | null>(null);
    const [walletDropdownOpen, setWalletDropdownOpen] = useState<boolean>(false);
    const [amount, setAmount] = useState<string>('');
    // const [pin, setPin] = useState<string>('');
    const [submitting, setSubmitting] = useState<boolean>(false);
    const [result, setResult] = useState<PaymentResult | null>(null);

    const copy = MODE_COPY[mode];
    const selectedWallet = wallets.find((w) => w.id === walletId) ?? null;
    const amountNumber = Number(amount.replace(/,/g, '')) || 0;
    /** Self-pay always targets the logged-in user when no subscriber id is passed from the parent. */
    const resolvedSubscriberUserId = subscriberUserId?.trim() || currentUserId;


    // console.log('resolvedSubscriberUserId', resolvedSubscriberUserId);

    const reset = useCallback((): void => {
        setStep(1);
        setWalletId(null);
        setWalletDropdownOpen(false);
        setAmount(suggestedAmount > 0 ? String(suggestedAmount) : '');
        // setPin('');
        setSubmitting(false);
        setResult(null);
    }, [suggestedAmount]);

    const loadWallets = useCallback(async (): Promise<void> => {
        if (!resolvedBusinessCode || !currentUserId) {
            setWallets([]);
            return;
        }
        setWalletsLoading(true);
        try {
            const response = await sharedApis.getUserWallets({
                businessCode: resolvedBusinessCode,
                userId: currentUserId,
                pageNumber: 1,
                pageSize: 50,
            });
            const list = Array.isArray(response.data) ? response.data : [];
            setWallets(list);
            const activeWallet = list.find((w) => w.isActive) ?? list[0] ?? null;
            setWalletId(activeWallet?.id ?? null);
        } catch (error) {
            console.error('Failed to fetch wallets', error);
            toast.error('Failed to load wallets');
            setWallets([]);
        } finally {
            setWalletsLoading(false);
        }
    }, [resolvedBusinessCode, currentUserId]);

    useEffect(() => {
        if (!isOpen) return;
        reset();
        void loadWallets();
    }, [isOpen, reset, loadWallets]);

    const handleClose = useCallback((): void => {
        if (submitting) return;
        onClose();
        reset();
    }, [onClose, reset, submitting]);

    const canContinue =
        walletId != null &&
        amountNumber > 0 &&
        (maxAmount == null || amountNumber <= maxAmount);

    const handleSubmitPayment = async (): Promise<void> => {
        if (!resolvedBusinessCode) {
            toast.error('Missing business context.');
            return;
        }
        if (resolvedSubscriptionId == null) {
            toast.error('Missing subscription details.');
            return;
        }
        if (!resolvedSubscriberUserId) {
            toast.error('Missing subscriber account.');
            return;
        }
        if (selectedWallet == null) {
            toast.error('Please select a wallet.');
            return;
        }
        // PIN requirement gate disabled — re-enable when transaction PIN is required again.
        // if (pin.length !== 4) {
        //     toast.error('Please enter a valid PIN');
        //     return;
        // }

        setSubmitting(true);
        try {
            const requestMeta = {
                businessCode: resolvedBusinessCode,
                subscriptionId: resolvedSubscriptionId,
                subscriberUserId: resolvedSubscriberUserId,
            };

            const response =
                mode === 'commitment'
                    ? await sharedApis.initiateCommitmentPaymentForInputFinancing(requestMeta, {
                        amount: amountNumber,
                        walletProviderId: selectedWallet.walletProviderId,
                        walletPin: '',
                    })
                    : // TODO: `record-repayment` has no wallet-PIN field in its body. Confirm with
                    // backend whether the wallet debit is PIN-gated via a separate validate-pin
                    // call before this request — if so, call that here first and only proceed
                    // to recordRepaymentForInputFinancing once it succeeds.
                    await sharedApis.recordRepaymentForInputFinancing(requestMeta, {
                        amount: amountNumber,
                        paymentChannel: InputFinancingPaymentChannel.Wallet,
                        walletProviderId: selectedWallet.walletProviderId,
                    });

            if (!response.succeeded) {
                toast.error(response.message || 'Payment failed. Please check your PIN or balance.');
                return;
            }

            let updatedWallets = wallets;
            try {
                const refreshed = await sharedApis.getUserWallets({
                    businessCode: resolvedBusinessCode,
                    userId: currentUserId,
                    pageNumber: 1,
                    pageSize: 50,
                });
                updatedWallets = Array.isArray(refreshed.data) ? refreshed.data : wallets;
            } catch {
                // non-fatal — fall back to pre-payment balances
            }

            setResult({
                referenceId: response.data?.reference ?? response.data?.transactionId ?? `TRX-${Date.now()}`,
                wallets: updatedWallets,
            });
            toast.success(mode === 'commitment' ? 'Commitment payment collected.' : 'Repayment successful.');
            setStep(3);
        } catch (error) {
            console.error('Self-pay submission failed', error);
            toast.error(getApiErrorMessage(error, 'Payment failed. Please check your PIN or balance.'));
        } finally {
            setSubmitting(false);
        }
    };

    const handleContinue = (): void => {
        if (!canContinue || submitting) return;
        // PIN step bypassed — submit directly from step 1.
        // setStep(2);
        void handleSubmitPayment();
    };

    const handleDone = (): void => {
        reset();
        onClose();
        onSuccess();
    };

    const handleViewReceipt = (): void => {
        if (result == null) return;
        if (onViewReceipt) onViewReceipt(result.referenceId);
        handleDone();
    };

    return (
        <>
            <Modal isOpen={isOpen && step !== 3} onClose={handleClose}>
                <div className="p-4">
                    {step === 1 && (
                        <>
                            <div className="flex flex-col items-center py-6 gap-1">
                                <div className="p-1 bg-[#22FFB90D] rounded-2xl mb-2">
                                    <div className="p-3 bg-white border-[1.3px] border-[#008F62] rounded-2xl drop-shadow-[0px_1px_4px_2px_rgba(0,0,0,0.02)]">
                                        <Payments24dpIcon className="w-6 h-6 text-[#059669]" />
                                    </div>
                                </div>
                                <h2 className="text-[#1e1e1e] text-[18px] font-semibold">{copy.title}</h2>
                                <p className="text-[#686868] text-[13px] mt-1 mb-4 text-center">{copy.subtitle}</p>
                                {(subscriberName ?? packageName) && (
                                    <p className="text-[12px] text-[#9ca3af] text-center">
                                        {[packageName, subscriberName].filter(Boolean).join(' · ')}
                                    </p>
                                )}
                            </div>

                            <div className="space-y-4 bg-[#FCFCFC] -mx-4 p-4">
                                <div>
                                    <label id="self-pay-wallet-label" className="block text-[#686868] text-[13px] font-medium mb-2">
                                        Select Wallet Provider
                                    </label>
                                    <div className="relative">
                                        <button
                                            type="button"
                                            onClick={() => setWalletDropdownOpen((open) => !open)}
                                            disabled={walletsLoading || wallets.length === 0}
                                            className={FIELD_SELECT_CLASS}
                                            aria-haspopup="listbox"
                                            aria-expanded={walletDropdownOpen}
                                            aria-labelledby="self-pay-wallet-label"
                                        >
                                            <span className={selectedWallet ? 'text-[#1E1E1E]' : 'text-[#B9B9B9]'}>
                                                {walletsLoading
                                                    ? 'Loading wallets…'
                                                    : selectedWallet
                                                        ? selectedWallet.providerName
                                                        : 'Select'}
                                            </span>
                                            <ChevronDown className="w-4 h-4 text-[#686868]" />
                                        </button>
                                        {walletDropdownOpen && wallets.length > 0 && (
                                            <ul
                                                className="absolute z-10 mt-1 w-full border border-[#e4e4e6] rounded-[12px] bg-white shadow-lg max-h-48 overflow-auto"
                                                role="listbox"
                                            >
                                                {wallets.map((opt) => (
                                                    <li
                                                        key={opt.id}
                                                        role="option"
                                                        aria-selected={walletId === opt.id}
                                                        onClick={() => {
                                                            setWalletId(opt.id);
                                                            setWalletDropdownOpen(false);
                                                        }}
                                                        className="px-4 py-3 text-[13px] text-[#1e1e1e] hover:bg-[#f1f1f3] cursor-pointer flex items-center justify-between"
                                                    >
                                                        <span>{opt.providerName}</span>
                                                        <span className="text-[#9ca3af]">
                                                            {formatInputFinancingCurrency(opt.walletBalance || 0)}
                                                        </span>
                                                    </li>
                                                ))}
                                            </ul>
                                        )}
                                    </div>
                                </div>

                                <div>
                                    <label htmlFor="self-pay-amount" className="block text-[#686868] text-[13px] font-medium mb-2">
                                        Amount (₦)
                                    </label>
                                    <input
                                        id="self-pay-amount"
                                        type="text"
                                        inputMode="decimal"
                                        value={amount}
                                        onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ''))}
                                        placeholder="Enter amount"
                                        className={FIELD_INPUT_CLASS}
                                    />
                                    {maxAmount != null && maxAmount > 0 && (
                                        <p className="mt-1.5 text-[12px] text-[#9ca3af]">
                                            Outstanding balance: {formatInputFinancingCurrency(maxAmount)}
                                        </p>
                                    )}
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
                                    onClick={handleContinue}
                                    disabled={!canContinue || submitting}
                                    className="flex-1 px-4 py-3 bg-[#059669] text-white rounded-[16px] text-[14px] font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    {submitting ? 'Processing…' : 'Continue'}
                                </button>
                            </div>
                        </>
                    )}

                    {/* PIN requirement gate — re-enable when transaction PIN is required again.
                    {step === 2 && (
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
                                <label htmlFor="self-pay-pin" className="block text-[#686868] text-[13px] font-medium mb-2">
                                    Enter 4 digit PIN
                                </label>
                                <input
                                    id="self-pay-pin"
                                    type="password"
                                    inputMode="numeric"
                                    autoComplete="off"
                                    value={pin}
                                    onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                                    placeholder="Enter PIN"
                                    className={`${FIELD_INPUT_CLASS} tracking-[6px]`}
                                    aria-label="Transaction PIN"
                                />
                            </div>
                            <div className="flex gap-2 mt-6">
                                <button
                                    type="button"
                                    onClick={() => setStep(1)}
                                    disabled={submitting}
                                    className="flex-1 px-4 py-3 border border-[#e4e4e6] rounded-[16px] text-[#686868] text-[14px] font-medium"
                                >
                                    Back
                                </button>
                                <button
                                    type="button"
                                    onClick={() => void handleSubmitPayment()}
                                    disabled={pin.length !== 4 || submitting}
                                    className="flex-1 px-4 py-3 bg-[#059669] text-white rounded-[16px] text-[14px] font-medium disabled:opacity-50"
                                >
                                    {submitting ? 'Confirming…' : 'Confirm'}
                                </button>
                            </div>
                        </>
                    )}
                    */}
                </div>
            </Modal>

            <Modal width="539px" isOpen={isOpen && step === 3} onClose={handleDone}>
                <div className="flex flex-col overflow-hidden rounded-[16px] bg-white mt-6" role="status" aria-live="polite">
                    <div className="relative border-b border-[#efeff3] bg-white px-4 pb-8 pt-10">
                        <div className="flex flex-col items-center gap-6 text-center">
                            <div
                                className="flex size-[55px] shrink-0 items-center justify-center rounded-[16px] border-[1.3px] border-[#008f62] bg-white shadow-[0px_0px_4px_0px_rgba(0,0,0,0.1),0px_0px_0px_7.532px_rgba(34,255,185,0.05)]"
                                aria-hidden
                            >
                                <Check_Circle_Icon className="size-6 text-[#008f62]" />
                            </div>
                            <div className="flex w-full flex-col gap-2">
                                <h2 className="text-[16px] font-semibold leading-[1.2] text-[#1e1e1e]">{copy.successTitle}</h2>
                                <p className="text-[13px] font-normal leading-[1.2] text-[#686868]">
                                    {copy.successMessage(formatInputFinancingCurrency(amountNumber))}
                                </p>
                            </div>
                        </div>
                    </div>

                    {mode === 'commitment' ? (
                        <div className="flex gap-2 bg-white p-4">
                            <button
                                type="button"
                                onClick={handleDone}
                                className="flex h-10 flex-1 items-center justify-center rounded-[16px] border border-white bg-[#059669] px-4 py-2.5 text-[14px] font-medium leading-[1.2] text-white shadow-[0px_1px_2px_0px_rgba(12,156,111,0.48),0px_0px_0px_1px_#10d194]"
                            >
                                Continue
                            </button>
                        </div>
                    ) : (
                        <>
                            <div className="bg-[#fcfcfc] p-4">
                                <div className="rounded-[16px] border border-[#efeff3] bg-white p-4">
                                    <div className="flex flex-col gap-4 text-[13px] leading-[1.2]">
                                        <p className="text-[#686868]">Updated Balances</p>
                                        {result?.wallets.map((w) => (
                                            <div key={w.id} className="flex w-full items-center justify-between gap-3">
                                                <span className="shrink-0 text-[#686868]">{w.providerName}</span>
                                                <span className="min-w-0 text-right font-normal text-[#1e1e1e]">
                                                    {formatInputFinancingCurrency(w.walletBalance || 0)}
                                                </span>
                                            </div>
                                        ))}
                                        <div className="flex w-full items-center justify-between gap-3 pt-2 border-t border-[#efeff3]">
                                            <span className="shrink-0 text-[#686868]">Reference ID</span>
                                            <span className="min-w-0 text-right font-normal text-[#1e1e1e]">
                                                {result?.referenceId ?? '—'}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="flex gap-2 border-t border-[#efeff3] bg-white p-4">
                                <button
                                    type="button"
                                    onClick={handleDone}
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
                        </>
                    )}
                </div>
            </Modal>
        </>
    );
};

export default SelfPayModal;