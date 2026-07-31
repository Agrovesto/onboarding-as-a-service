import { Dialog, Transition } from '@headlessui/react';
import { ChevronDown, Loader2, X } from 'lucide-react';
import { Fragment, useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';

import {
  DEFAULT_COMMITMENT_PAYMENT_CHANNEL,
  formatInputFinancingCurrency,
  parseCommitmentAmountInput,
} from '../utils/inputFinancingHelpers';

import { initiateCommitmentPaymentForInputFinancing } from '@/services/organization/input-financing/inputfinancing.service';
import { sharedApis } from '@/services/shared';
import type { WalletProvider } from '@/services/shared/type';
import { getApiErrorMessage } from '@/utils/getApiErrorMessage';

export interface InitiateCommitmentPaymentModalProps {
  isOpen: boolean;
  businessCode: string | null;
  organizationCode: string | null;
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
  organizationCode,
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
  const [walletProviders, setWalletProviders] = useState<WalletProvider[]>([]);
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
      const response = await sharedApis.getWalletProviders({ businessCode });
      // API nests display fields under `walletProvider`.
      setWalletProviders((response.data ?? []).map((row) => row.walletProvider));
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

  // this is the function that is used to confirm the commitment payment
  const handleConfirm = async (): Promise<void> => {
    if (
      !businessCode ||
      !organizationCode ||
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
        { businessCode, organizationCode },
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

                  <div className="mx-auto mb-4 flex items-center justify-center">
                    <svg width="71" height="71" viewBox="0 0 71 71" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <g filter="url(#filter0_dd_1674_79048)">
                        <rect x="7.53125" y="7.53125" width="55" height="55" rx="16" fill="white" />
                        <rect x="8.03125" y="8.03125" width="54" height="54" rx="15.5" stroke="#008F62" />
                        <path d="M26.0312 43.5312C25.4813 43.5312 25.0104 43.3354 24.6188 42.9438C24.2271 42.5521 24.0312 42.0813 24.0312 41.5312V30.5312H26.0312V41.5312H43.0312V43.5312H26.0312ZM30.0312 39.5312C29.4813 39.5312 29.0104 39.3354 28.6188 38.9438C28.2271 38.5521 28.0312 38.0813 28.0312 37.5312V29.5312C28.0312 28.9813 28.2271 28.5104 28.6188 28.1188C29.0104 27.7271 29.4813 27.5312 30.0312 27.5312H44.0312C44.5813 27.5312 45.0521 27.7271 45.4438 28.1188C45.8354 28.5104 46.0312 28.9813 46.0312 29.5312V37.5312C46.0312 38.0813 45.8354 38.5521 45.4438 38.9438C45.0521 39.3354 44.5813 39.5312 44.0312 39.5312H30.0312ZM32.0312 37.5312C32.0312 36.9812 31.8354 36.5104 31.4437 36.1188C31.0521 35.7271 30.5813 35.5312 30.0312 35.5312V37.5312H32.0312ZM42.0312 37.5312H44.0312V35.5312C43.4813 35.5312 43.0104 35.7271 42.6187 36.1188C42.2271 36.5104 42.0312 36.9812 42.0312 37.5312ZM37.0312 36.5312C37.8646 36.5312 38.5729 36.2396 39.1562 35.6562C39.7396 35.0729 40.0312 34.3646 40.0312 33.5312C40.0312 32.6979 39.7396 31.9896 39.1562 31.4062C38.5729 30.8229 37.8646 30.5312 37.0312 30.5312C36.1979 30.5312 35.4896 30.8229 34.9062 31.4062C34.3229 31.9896 34.0312 32.6979 34.0312 33.5312C34.0312 34.3646 34.3229 35.0729 34.9062 35.6562C35.4896 36.2396 36.1979 36.5312 37.0312 36.5312ZM30.0312 31.5312C30.5813 31.5312 31.0521 31.3354 31.4437 30.9438C31.8354 30.5521 32.0312 30.0812 32.0312 29.5312H30.0312V31.5312ZM44.0312 31.5312V29.5312H42.0312C42.0312 30.0812 42.2271 30.5521 42.6187 30.9438C43.0104 31.3354 43.4813 31.5312 44.0312 31.5312Z" fill="#059669" />
                      </g>
                      <defs>
                        <filter id="filter0_dd_1674_79048" x="-0.00108528" y="-0.00108528" width="70.0647" height="70.0647" filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
                          <feFlood floodOpacity="0" result="BackgroundImageFix" />
                          <feColorMatrix in="SourceAlpha" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0" result="hardAlpha" />
                          <feMorphology radius="7.53234" operator="dilate" in="SourceAlpha" result="effect1_dropShadow_1674_79048" />
                          <feOffset />
                          <feComposite in2="hardAlpha" operator="out" />
                          <feColorMatrix type="matrix" values="0 0 0 0 0.133333 0 0 0 0 1 0 0 0 0 0.725556 0 0 0 0.05 0" />
                          <feBlend mode="normal" in2="BackgroundImageFix" result="effect1_dropShadow_1674_79048" />
                          <feColorMatrix in="SourceAlpha" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0" result="hardAlpha" />
                          <feOffset />
                          <feGaussianBlur stdDeviation="2" />
                          <feComposite in2="hardAlpha" operator="out" />
                          <feColorMatrix type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0.1 0" />
                          <feBlend mode="normal" in2="effect1_dropShadow_1674_79048" result="effect2_dropShadow_1674_79048" />
                          <feBlend mode="normal" in="SourceGraphic" in2="effect2_dropShadow_1674_79048" result="shape" />
                        </filter>
                      </defs>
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
                          Payment Provider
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
