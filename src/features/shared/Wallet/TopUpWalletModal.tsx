/* eslint-disable @typescript-eslint/no-unnecessary-condition */
/* eslint-disable jsx-a11y/click-events-have-key-events */
import { CheckCircle2, ChevronDown, Copy, Hash, Landmark, Pencil, Wallet } from 'lucide-react';
import { useCallback, useLayoutEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';

import { Wallet_Stack_Icon, Pencil_Edit_02_Icon, Hash_Icon } from '@/components/iconSvgs';
import Modal from '@/components/ui/modal';
import {AgentWalletListItem} from '@/services/agent/type';

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

export type TopUpPaymentMethod = 'BANK_TRANSFER' | 'USSD';

/**
 * Minimal shape this modal needs to know about a wallet. Map your real
 * `AgentWalletListItem` (or whatever list you already fetch) into this
 * shape when passing it in as the `wallets` prop.
 */
export interface TopUpWalletOption {
  code: number;
  name: string;
  /** Current balance, used to compute the simulated new balance after top up. */
  balance?: number;
}

interface InitiateTopUpPayload {
  walletCode: number;
  amount: number;
  paymentMethod: TopUpPaymentMethod;
}

interface InitiateTopUpResponse {
  reference: string;
  processingFee: number;
  paymentMethod: TopUpPaymentMethod;
  // USSD branch
  ussdCode?: string;
  // Bank transfer branch
  bankName?: string;
  accountNumber?: string;
  accountName?: string;
  referenceCode?: string;
}

interface ConfirmTopUpResponse {
  newBalance: number;
  amountCredited: number;
}

/* ------------------------------------------------------------------ */
/*  Mock API layer                                                     */
/*                                                                      */
/*  TODO(api): replace the bodies of these two functions with real      */
/*  network calls once the top-up endpoints exist. Keep the function    */
/*  signatures (and the shapes above) the same so nothing else in this  */
/*  component has to change, e.g.:                                      */
/*                                                                      */
/*    initiateTopUp: (payload) =>                                       */
/*      walletTopUpApis.initiate(                                       */
/*        { businessCode, organizationCode, userId },                   */
/*        payload,                                                      */
/*      ).then((res) => res.data)                                       */
/*                                                                      */
/*    confirmTopUp: (reference) =>                                      */
/*      walletTopUpApis.confirm(                                        */
/*        { businessCode, organizationCode, userId },                   */
/*        reference,                                                    */
/*      ).then((res) => res.data)                                       */
/* ------------------------------------------------------------------ */

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// TODO: Mock fee calculation — replace once the backend returns an authoritative fee.
function computeProcessingFee(amount: number): number {
  if (!amount || amount <= 0) return 0;
  return Math.min(500, Math.max(50, Math.round(amount * 0.004)));
}

const mockTopUpApis = {
  initiateTopUp: async (payload: InitiateTopUpPayload): Promise<InitiateTopUpResponse> => {
    await wait(900);
    const reference = `TOPUP-${Date.now()}`;
    const processingFee = computeProcessingFee(payload.amount);

    if (payload.paymentMethod === 'USSD') {
      return {
        reference,
        processingFee,
        paymentMethod: 'USSD',
        ussdCode: `*123000*${Math.round(payload.amount)}#`,
      };
    }

    return {
      reference,
      processingFee,
      paymentMethod: 'BANK_TRANSFER',
      bankName: 'Wema Bank',
      accountNumber: '8153489995',
      accountName: 'Farmvest Wallet Ltd',
      referenceCode: reference.slice(-7),
    };
  },

  confirmTopUp: async (
    _reference: string,
    payload: { amount: number; currentBalance: number }
  ): Promise<ConfirmTopUpResponse> => {
    await wait(1200);
    return {
      newBalance: payload.currentBalance + payload.amount,
      amountCredited: payload.amount,
    };
  },
};

/* ------------------------------------------------------------------ */
/*  Helpers                                                             */
/* ------------------------------------------------------------------ */

const formatCurrency = (value: number): string =>
  `₦${value.toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const paymentMethodOptions: { code: TopUpPaymentMethod; name: string }[] = [
  { code: 'BANK_TRANSFER', name: 'Bank Transfer' },
  { code: 'USSD', name: 'USSD' },
];

async function copyToClipboard(value: string, label: string) {
  try {
    await navigator.clipboard.writeText(value);
    toast.success(`${label} copied`);
  } catch {
    toast.error(`Couldn't copy ${label.toLowerCase()}`);
  }
}

/* ------------------------------------------------------------------ */
/*  Component                                                           */
/* ------------------------------------------------------------------ */

interface TopUpWalletModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  /** Wallets the user can top up. */
  wallets: AgentWalletListItem[];
  /**
   * Preselect (and lock) a specific wallet — pass this when opening the
   * modal from within a specific wallet's own page/card so the user can't
   * change which wallet is being funded.
   */
  defaultWalletId?: number | undefined;
}

const TopUpWalletModal = ({ isOpen, onClose, onSuccess, wallets, defaultWalletId }: TopUpWalletModalProps) => {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [walletCode, setWalletCode] = useState<number | null>(defaultWalletId ?? null);
  const [walletDropdownOpen, setWalletDropdownOpen] = useState(false);
  const [amount, setAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<TopUpPaymentMethod | null>(null);
  const [paymentDropdownOpen, setPaymentDropdownOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [topUpDetails, setTopUpDetails] = useState<InitiateTopUpResponse | null>(null);
  const [successDetails, setSuccessDetails] = useState<ConfirmTopUpResponse | null>(null);

  const isWalletLocked = !!defaultWalletId;
  const selectedWallet = wallets.find((w) => w.id === walletCode) ?? null;
  const selectedPaymentMethod = paymentMethodOptions.find((p) => p.code === paymentMethod) ?? null;
  const amountNumber = Number(amount.replace(/,/g, '')) || 0;
  const processingFee = topUpDetails?.processingFee ?? computeProcessingFee(amountNumber);
  const total = amountNumber + processingFee;

  const reset = useCallback(() => {
    setStep(1);
    setWalletCode(defaultWalletId ?? null);
    setWalletDropdownOpen(false);
    setAmount('');
    setPaymentMethod(null);
    setPaymentDropdownOpen(false);
    setSubmitting(false);
    setTopUpDetails(null);
    setSuccessDetails(null);
  }, [defaultWalletId]);

  const handleClose = useCallback(() => {
    onClose();
    reset();
  }, [onClose, reset]);

  useLayoutEffect(() => {
    if (isOpen) {
      reset();
    }
  }, [isOpen, reset]);

  const canContinueStep1 = !!walletCode && amountNumber > 0 && !!paymentMethod;

  const handleProceedToPayment = async () => {
    if (!selectedWallet || !paymentMethod) return;
    setSubmitting(true);
    try {
      const res = await mockTopUpApis.initiateTopUp({
        walletCode: selectedWallet.id,
        amount: amountNumber,
        paymentMethod,
      });
      setTopUpDetails(res);
      setStep(3);
    } catch (error) {
      console.error('Initiate top up error:', error);
      toast.error('Failed to start the top up. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmPayment = async () => {
    if (!topUpDetails || !selectedWallet) return;
    setSubmitting(true);
    try {
      const res = await mockTopUpApis.confirmTopUp(topUpDetails.reference, {
        amount: amountNumber,
        currentBalance: selectedWallet.walletBalance ?? 0,
      });
      setSuccessDetails(res);
      setStep(4);
    } catch (error) {
      console.error('Confirm top up error:', error);
      toast.error("We couldn't confirm this payment. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const goToWallet = () => {
    reset();
    void onSuccess();
    void navigate('/agent/wallet');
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
                    <Wallet_Stack_Icon color="#008F62" className="w-6 h-6" />
                  </div>
                </div>
                <h2 className="text-[#1e1e1e] text-[18px] font-semibold">Top Up Wallet</h2>
                <p className="text-[#686868] text-[13px] mt-1 mb-4 text-center">
                  Add funds to your wallet to make payments and manage your input obligations.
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
                  <label className="block text-[#686868] text-[13px] font-medium mb-2">Amount</label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ''))}
                    placeholder="₦0.00"
                    className="w-full px-4 py-3 border border-[#e4e4e6] rounded-[12px] text-[13px] text-[#1e1e1e] outline-none focus:border-[#059669] focus:ring-1 focus:ring-[#059669]"
                    aria-label="Amount"
                  />
                </div>

                <div>
                  <label className="block text-[#686868] text-[13px] font-medium mb-2">Payment Method</label>
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setPaymentDropdownOpen((open) => !open)}
                      className="w-full flex items-center justify-between px-4 py-3 border border-[#e4e4e6] rounded-[12px] text-left text-[13px] text-[#1e1e1e] bg-white"
                      aria-haspopup="listbox"
                      aria-expanded={paymentDropdownOpen}
                    >
                      <span className={selectedPaymentMethod ? 'text-[#1E1E1E]' : 'text-[#B9B9B9]'}>{selectedPaymentMethod ? selectedPaymentMethod.name : 'Select'}</span>
                      <ChevronDown className="w-4 h-4 text-[#686868]" />
                    </button>
                    {paymentDropdownOpen && (
                      <ul
                        className="absolute z-10 mt-1 w-full border border-[#e4e4e6] rounded-[12px] bg-white shadow-lg max-h-48 overflow-auto"
                        role="listbox"
                      >
                        {paymentMethodOptions.map((opt) => (
                          <li
                            key={opt.code}
                            role="option"
                            aria-selected={paymentMethod === opt.code}
                            onClick={() => {
                              setPaymentMethod(opt.code);
                              setPaymentDropdownOpen(false);
                            }}
                            className="px-4 py-3 text-[13px] text-[#1e1e1e] hover:bg-[#f1f1f3] cursor-pointer"
                          >
                            {opt.name}
                          </li>
                        ))}
                      </ul>
                    )}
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
                  onClick={() => setStep(2)}
                  disabled={!canContinueStep1}
                  className="flex-1 px-4 py-3 bg-[#059669] text-white rounded-[16px] text-[14px] font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Continue
                </button>
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <div className="flex flex-col items-center py-6 gap-1">
                <div className="p-1 bg-[#22FFB90D] rounded-2xl mb-2">
                  <div className="p-3 bg-white border-[1.3px] border-[#059669] rounded-2xl drop-shadow-[0px_1px_4px_2px_rgba(0,0,0,0.02)]">
                    <Wallet_Stack_Icon color="#059669" className="w-6 h-6" />
                  </div>
                </div>
                <h2 className="text-[#1e1e1e] text-[18px] font-semibold">Confirm Details</h2>
              </div>
              <div className="bg-[#FCFCFC] -mx-4 p-4">
                <div className="p-4 border border-[#e4e4e6] rounded-[12px] bg-[#fafafa] space-y-3">
                  <div className="flex justify-between text-[13px] items-center">
                    <span className="text-[#686868]">Summary</span>
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="flex items-center gap-1 text-[#059669] text-[13px] font-medium"
                    >
                      <Pencil_Edit_02_Icon className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="flex justify-between text-[13px]">
                    <span className="text-[#686868]">Wallet</span>
                    <span className="text-[#1e1e1e] font-medium">{selectedWallet?.providerName}</span>
                  </div>
                  <div className="flex justify-between text-[13px]">
                    <span className="text-[#686868]">Amount</span>
                    <span className="text-[#1e1e1e] font-medium">{formatCurrency(amountNumber)}</span>
                  </div>
                  <div className="flex justify-between text-[13px]">
                    <span className="text-[#686868]">Processing Fee</span>
                    <span className="text-[#1e1e1e] font-medium">{formatCurrency(processingFee)}</span>
                  </div>
                  <div className="flex justify-between text-[13px] pt-2 border-t border-[#e4e4e6]">
                    <span className="text-[#686868]">Total</span>
                    <span className="text-[#1e1e1e] font-semibold">{formatCurrency(total)}</span>
                  </div>
                </div>
                <p className="text-[#686868] text-[12px] mt-3 text-center">
                  Review the details before proceeding
                </p>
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
                  onClick={() => void handleProceedToPayment()}
                  disabled={submitting}
                  className="flex-1 px-4 py-3 bg-[#059669] text-white rounded-[16px] text-[14px] font-medium disabled:opacity-50"
                >
                  {submitting ? 'Processing…' : 'Proceed to Payment'}
                </button>
              </div>
            </>
          )}

          {step === 3 && topUpDetails?.paymentMethod === 'USSD' && (
            <>
              <div className="flex flex-col items-center py-6 gap-1">
                <div className="p-1 bg-[#22FFB90D] rounded-2xl mb-2">
                  <div className="p-3 bg-white border-[1.3px] border-[#008F62] rounded-2xl drop-shadow-[0px_1px_4px_2px_rgba(0,0,0,0.02)]">
                    <Hash_Icon color="#059669" className="w-6 h-6" />
                  </div>
                </div>
                <h2 className="text-[#1e1e1e] text-[18px] font-semibold">Complete via USSD</h2>
                <p className="text-[#686868] text-[13px] mt-1 mb-4 text-center">
                  Dial the code below on your registered phone number
                </p>
              </div>
              <div className="bg-[#FCFCFC] -mx-4 p-4">
                <button
                  type="button"
                  onClick={() => void copyToClipboard(topUpDetails.ussdCode ?? '', 'USSD code')}
                  className="w-full flex items-center justify-center gap-2 px-4 py-4 border border-[#e4e4e6] rounded-[12px] bg-white text-[#1e1e1e] text-[18px] font-semibold tracking-wide"
                >
                  {topUpDetails.ussdCode}
                  <Copy className="w-4 h-4 text-[#686868]" />
                </button>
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
                  onClick={() => void handleConfirmPayment()}
                  disabled={submitting}
                  className="flex-1 px-4 py-3 bg-[#059669] text-white rounded-[16px] text-[14px] font-medium disabled:opacity-50"
                >
                  {submitting ? 'Confirming…' : 'I Have Completed Payment'}
                </button>
              </div>
            </>
          )}

          {step === 3 && topUpDetails?.paymentMethod === 'BANK_TRANSFER' && (
            <>
              <div className="flex flex-col items-center py-6 gap-1">
                <div className="p-1 bg-[#22FFB90D] rounded-2xl mb-2">
                  <div className="p-3 bg-white border-[1.3px] border-[#008F62] rounded-2xl drop-shadow-[0px_1px_4px_2px_rgba(0,0,0,0.02)]">
                    <Hash_Icon color="#059669" className="w-6 h-6" />
                  </div>
                </div>
                <h2 className="text-[#1e1e1e] text-[18px] font-semibold">Transfer to Fund Wallet</h2>
              </div>
              <div className="bg-[#FCFCFC] -mx-4 p-4">
                <div className="p-4 border border-[#e4e4e6] rounded-[12px] bg-[#fafafa] space-y-3">
                  <div className="flex justify-between text-[13px]">
                    <span className="text-[#686868]">Bank Name</span>
                    <span className="text-[#1e1e1e] font-medium">{topUpDetails.bankName}</span>
                  </div>
                  <div className="flex justify-between text-[13px] items-center">
                    <span className="text-[#686868]">Account Number</span>
                    <button
                      type="button"
                      onClick={() => void copyToClipboard(topUpDetails.accountNumber ?? '', 'Account number')}
                      className="flex items-center gap-1 text-[#1e1e1e] font-medium"
                    >
                      {topUpDetails.accountNumber}
                      <Copy className="w-3.5 h-3.5 text-[#686868]" />
                    </button>
                  </div>
                  <div className="flex justify-between text-[13px]">
                    <span className="text-[#686868]">Account Name</span>
                    <span className="text-[#1e1e1e] font-medium">{topUpDetails.accountName}</span>
                  </div>
                  <div className="flex justify-between text-[13px]">
                    <span className="text-[#686868]">Reference Code</span>
                    <span className="text-[#1e1e1e] font-medium">{topUpDetails.referenceCode}</span>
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
                  onClick={() => void handleConfirmPayment()}
                  disabled={submitting}
                  className="flex-1 px-4 py-3 bg-[#059669] text-white rounded-[16px] text-[14px] font-medium disabled:opacity-50"
                >
                  {submitting ? 'Confirming…' : 'I Have Sent the Money'}
                </button>
              </div>
            </>
          )}
        </div>
      </Modal>

      <Modal width="539px" isOpen={isOpen && step === 4} onClose={reset}>
        <div
          className="flex flex-col overflow-hidden rounded-[16px] borderx border-[#d5d5d9] bg-white mt-6"
          role="status"
          aria-live="polite"
        >
          <div className="relative border-b border-[#efeff3] bg-white px-4 pb-8 pt-10">
            <div className="flex flex-col items-center gap-6 text-center">
              <div
                className="flex size-[55px] shrink-0 items-center justify-center rounded-[16px] border-[1.3px] border-[#008f62] bg-white shadow-[0px_0px_4px_0px_rgba(0,0,0,0.1),0px_0px_0px_7.532px_rgba(34,255,185,0.05)]"
                aria-hidden
              >
                <CheckCircle2 className="size-6 text-[#008f62]" strokeWidth={2} />
              </div>
              <div className="flex w-full flex-col gap-2">
                <h2 className="text-[16px] font-semibold leading-[1.2] text-[#1e1e1e]">Created Successfully</h2>
                <p className="text-[13px] font-normal leading-[1.2] text-[#686868]">
                  {successDetails
                    ? `${formatCurrency(successDetails.amountCredited)} has been credited to your ${
                        selectedWallet?.providerName ?? 'wallet'
                      }.`
                    : 'Wallet funded successfully'}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-[#fcfcfc] p-4">
            <div className="rounded-[16px] border border-[#efeff3] bg-white p-4">
              <div className="flex flex-col gap-4 text-[13px] leading-[1.2]">
                <div className="flex w-full items-center justify-between gap-3">
                  <span className="shrink-0 text-[#686868]">New Balance</span>
                  <span className="min-w-0 text-right font-normal text-[#1e1e1e]">
                    {successDetails ? formatCurrency(successDetails.newBalance) : '—'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="flex gap-2 border-t border-[#efeff3] bg-white p-4">
            <button
              type="button"
              onClick={reset}
              className="flex h-10 flex-1 items-center justify-center rounded-[16px] border border-[#e8e8e8] bg-white px-4 py-2 text-[14px] font-medium leading-[1.2] text-[#414141] shadow-[0px_1px_2px_0px_rgba(16,24,40,0.05)]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={goToWallet}
              className="flex flex-1 items-center justify-center gap-2 rounded-[16px] border border-white bg-[#059669] px-4 py-2.5 text-[14px] font-medium leading-[1.2] text-white shadow-[0px_1px_2px_0px_rgba(12,156,111,0.48),0px_0px_0px_1px_#10d194]"
            >
              Go to Wallet
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
};

export default TopUpWalletModal;