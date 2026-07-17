import { Dialog, Transition } from '@headlessui/react';
import { ChevronDown, Loader2, X } from 'lucide-react';
import { Fragment, useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';

import {
  DEFAULT_COMMITMENT_PAYMENT_CHANNEL,
  formatInputFinancingCurrency,
  parseCommitmentAmountInput,
} from '../utils/inputFinancingHelpers';

import { farmerApis } from '@/services/farmer';
import type { WalletProviders } from '@/services/farmer/type';
import { initiateCommitmentPaymentForInputFinancing } from '@/services/organization/input-financing/inputfinancing.service';
import { getApiErrorMessage } from '@/utils/getApiErrorMessage';

export interface InitiateCommitmentPaymentModalProps {
  isOpen: boolean;
  businessCode: string | null;
  subscriptionId: number | null;
  subscriberUserId: string | null;
  subscriberName?: string;
  /** @deprecated Use totalCommitmentRequired */
  commitmentAmount?: number;
  packageName?: string;
  totalCommitmentRequired?: number;
  amountPaidSoFar?: number;
  outstandingBalance?: number;
  onClose: () => void;
  onSuccess?: () => void;
}

interface SummaryRowProps {
  label: string;
  value: string;
}

const FIELD_INPUT_CLASS =
  'w-full rounded-[10px] border border-[#e4e4e6] bg-white px-3 py-2 text-[14px] text-[#1e1e1e] outline-none placeholder:text-[#b9b9b9] focus:border-[#059669]';

const FIELD_SELECT_CLASS =
  'w-full appearance-none rounded-[10px] border border-[#e4e4e6] bg-white px-3 py-2 text-[14px] text-[#1e1e1e] outline-none focus:border-[#059669] disabled:bg-[#fafafa] disabled:text-[#9ca3af]';

/**
 * Label/value row inside the payment information summary card.
 */
const SummaryRow: React.FC<SummaryRowProps> = ({ label, value }) => (
  <div className="flex items-center justify-between gap-4 py-2">
    <span className="text-[13px] text-[#686868]">{label}</span>
    <span className="text-right text-[13px] font-medium text-[#1e1e1e]">{value}</span>
  </div>
);

/**
 * Modal for collecting a subscriber commitment payment with summary and capture fields.
 */
const InitiateCommitmentPaymentModal: React.FC<InitiateCommitmentPaymentModalProps> = ({
  isOpen,
  businessCode,
  subscriptionId,
  subscriberUserId,
  subscriberName,
  commitmentAmount = 0,
  packageName,
  totalCommitmentRequired,
  amountPaidSoFar = 0,
  outstandingBalance,
  onClose,
  onSuccess,
}) => {
  const [amountPaidInput, setAmountPaidInput] = useState<string>('');
  const [walletProviderId, setWalletProviderId] = useState<number | ''>('');
  const [walletProviders, setWalletProviders] = useState<WalletProviders[]>([]);
  const [walletProvidersLoading, setWalletProvidersLoading] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const resolvedTotalRequired = totalCommitmentRequired ?? commitmentAmount;
  const resolvedOutstanding =
    outstandingBalance ?? Math.max(resolvedTotalRequired - amountPaidSoFar, 0);

  const summaryRows = useMemo(
    () => [
      { label: 'Subscriber', value: subscriberName ?? '—' },
      { label: 'Package', value: packageName ?? '—' },
      {
        label: 'Total Commitment Required',
        value: formatInputFinancingCurrency(resolvedTotalRequired),
      },
      {
        label: 'Amount Paid So Far',
        value: formatInputFinancingCurrency(amountPaidSoFar),
      },
      {
        label: 'Outstanding Balance',
        value: formatInputFinancingCurrency(resolvedOutstanding),
      },
    ],
    [
      amountPaidSoFar,
      packageName,
      resolvedOutstanding,
      resolvedTotalRequired,
      subscriberName,
    ],
  );

  const loadWalletProviders = useCallback(async (): Promise<void> => {
    if (!businessCode) {
      setWalletProviders([]);
      return;
    }
    setWalletProvidersLoading(true);
    try {
      const list = await farmerApis.fetchWalletProviders({ businessCode });
      setWalletProviders(Array.isArray(list) ? list : []);
    } catch (error) {
      console.error('Failed to fetch wallet providers', error);
      toast.error('Failed to load wallet providers.');
      setWalletProviders([]);
    } finally {
      setWalletProvidersLoading(false);
    }
  }, [businessCode]);

  useEffect(() => {
    if (!isOpen) {
      setAmountPaidInput('');
      setWalletProviderId('');
      return;
    }

    void loadWalletProviders();

    if (resolvedOutstanding > 0) {
      setAmountPaidInput(String(resolvedOutstanding));
    }
  }, [isOpen, loadWalletProviders, resolvedOutstanding]);

  const handleConfirm = async (): Promise<void> => {
    if (
      !businessCode ||
      subscriptionId == null ||
      subscriptionId <= 0 ||
      !subscriberUserId ||
      isSubmitting
    ) {
      toast.error('Missing subscription details.');
      return;
    }

    const parsedAmount = parseCommitmentAmountInput(amountPaidInput);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      toast.error('Enter a valid amount paid.');
      return;
    }

    if (walletProviderId === '') {
      toast.error('Select a wallet provider.');
      return;
    }

    if (resolvedOutstanding > 0 && parsedAmount > resolvedOutstanding) {
      toast.error('Amount paid cannot exceed the outstanding balance.');
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await initiateCommitmentPaymentForInputFinancing(
        { businessCode },
        subscriptionId,
        subscriberUserId,
        {
          amount: parsedAmount,
          paymentChannel: DEFAULT_COMMITMENT_PAYMENT_CHANNEL,
          walletProviderId,
        },
      );
      if (!response.succeeded) {
        toast.error(response.message || 'Failed to collect commitment payment.');
        return;
      }
      toast.success(response.message || 'Commitment payment collected.');
      onClose();
      onSuccess?.();
    } catch (error) {
      console.error('Failed to collect commitment payment', error);
      toast.error(getApiErrorMessage(error, 'Failed to collect commitment payment.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Transition appear show={isOpen} as={Fragment}>
      <Dialog as="div" className="relative z-50" onClose={onClose}>
        <Transition.Child
          as={Fragment}
          enter="ease-out duration-300"
          enterFrom="opacity-0"
          enterTo="opacity-100"
          leave="ease-in duration-200"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
        >
          <div className="fixed inset-0 bg-black/40" />
        </Transition.Child>

        <div className="fixed inset-0 overflow-y-auto">
          <div className="flex min-h-full items-center justify-center p-4">
            <Transition.Child
              as={Fragment}
              enter="ease-out duration-300"
              enterFrom="opacity-0 scale-95"
              enterTo="opacity-100 scale-100"
              leave="ease-in duration-200"
              leaveFrom="opacity-100 scale-100"
              leaveTo="opacity-0 scale-95"
            >
              <Dialog.Panel className="w-full max-w-[480px] overflow-hidden rounded-[16px] bg-white shadow-xl">
                <div className="relative px-6 pb-2 pt-8 text-center">
                  <button
                    type="button"
                    onClick={onClose}
                    disabled={isSubmitting}
                    className="absolute right-6 top-6 text-[#7a7a7a] hover:text-[#1e1e1e] disabled:opacity-50"
                    aria-label="Close"
                  >
                    <X className="h-6 w-6" />
                  </button>

                  <div className="mx-auto mb-4 flex h-[56px] w-[56px] items-center justify-center rounded-[12px] border border-[#059669] bg-[#f0fdf9]">
                    <svg
                      width="28"
                      height="28"
                      viewBox="0 0 28 28"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                      aria-hidden
                    >
                      <path
                        d="M8.16699 9.625H12.1088C12.5729 9.625 13.0181 9.80937 13.3462 10.1376L15.167 11.9583"
                        stroke="#059669"
                        strokeWidth="0.875"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <path
                        d="M9.91699 14.875H8.16699"
                        stroke="#059669"
                        strokeWidth="0.875"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <path
                        d="M11.9587 11.375L13.1253 12.5417C13.4475 12.8638 13.4475 13.3862 13.1253 13.7083C12.8032 14.0305 12.2808 14.0305 11.9587 13.7083L11.0837 12.8333C10.5816 13.3354 9.78674 13.3919 9.21871 12.9659L9.04199 12.8333"
                        stroke="#059669"
                        strokeWidth="0.875"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <path
                        d="M9.91602 13.4173V16.0423C9.91602 17.1423 9.91602 17.6922 10.2577 18.0339C10.5994 18.3757 11.1494 18.3757 12.2493 18.3757H17.4993C18.5993 18.3757 19.1492 18.3757 19.491 18.0339C19.8327 17.6922 19.8327 17.1423 19.8327 16.0423V14.2923C19.8327 13.1924 19.8327 12.6424 19.491 12.3007C19.1492 11.959 18.5993 11.959 17.4993 11.959H12.541"
                        stroke="#059669"
                        strokeWidth="0.875"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <path
                        d="M15.8952 15.1673C15.8952 15.7311 15.4381 16.1882 14.8743 16.1882C14.3106 16.1882 13.8535 15.7311 13.8535 15.1673C13.8535 14.6035 14.3106 14.1465 14.8743 14.1465C15.4381 14.1465 15.8952 14.6035 15.8952 15.1673Z"
                        stroke="#059669"
                        strokeWidth="0.875"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </div>

                  <Dialog.Title className="text-[20px] font-semibold text-[#1e1e1e]">
                    Collect Subscriber Commitment
                  </Dialog.Title>
                </div>

                <div className="space-y-5 px-6 pb-6">
                  <div>
                    <p className="mb-2 text-[13px] font-medium text-[#686868]">Payment Information</p>
                    <div className="rounded-[12px] border border-[#efeff3] px-4 py-1">
                      {summaryRows.map((row) => (
                        <SummaryRow key={row.label} label={row.label} value={row.value} />
                      ))}
                    </div>
                  </div>

                  <div>
                    <p className="mb-3 text-[13px] font-medium text-[#686868]">Payment Capture</p>
                    <div className="space-y-4">
                      <div>
                        <label
                          className="mb-1 block text-[13px] text-[#686868]"
                          htmlFor="commitment-amount-paid"
                        >
                          Amount Paid (₦)
                        </label>
                        <input
                          id="commitment-amount-paid"
                          type="text"
                          inputMode="decimal"
                          value={amountPaidInput}
                          onChange={(event) => setAmountPaidInput(event.target.value)}
                          placeholder="Enter amount"
                          className={FIELD_INPUT_CLASS}
                        />
                      </div>
                      <div>
                        <label
                          className="mb-1 block text-[13px] text-[#686868]"
                          htmlFor="commitment-wallet-provider"
                        >
                          Wallet Provider
                        </label>
                        <div className="relative">
                          <select
                            id="commitment-wallet-provider"
                            value={walletProviderId}
                            onChange={(event) => {
                              const { value } = event.target;
                              if (value === '') {
                                setWalletProviderId('');
                                return;
                              }
                              setWalletProviderId(Number(value));
                            }}
                            disabled={walletProvidersLoading || walletProviders.length === 0}
                            className={FIELD_SELECT_CLASS}
                          >
                            <option value="">
                              {walletProvidersLoading
                                ? 'Loading providers...'
                                : 'Select'}
                            </option>
                            {walletProviders.map((provider) => (
                              <option key={provider.providerId} value={provider.providerId}>
                                {provider.name}
                              </option>
                            ))}
                          </select>
                          <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#686868]" />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex gap-3 border-t border-[#efeff3] px-6 py-4">
                  <button
                    type="button"
                    onClick={onClose}
                    disabled={isSubmitting}
                    className="flex-1 rounded-[16px] border border-[#E8E8E8] px-4 py-3 text-[14px] text-[#1e1e1e] hover:bg-[#f8f8f8] disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleConfirm()}
                    disabled={isSubmitting || walletProvidersLoading}
                    className="flex flex-1 items-center justify-center gap-2 rounded-[16px] border border-[#059669] bg-[#059669] px-4 py-3 text-[14px] text-white hover:bg-[#047857] disabled:opacity-50"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Processing…
                      </>
                    ) : (
                      'Confirm Payment'
                    )}
                  </button>
                </div>
              </Dialog.Panel>
            </Transition.Child>
          </div>
        </div>
      </Dialog>
    </Transition>
  );
};

export default InitiateCommitmentPaymentModal;
