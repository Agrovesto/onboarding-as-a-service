import { Dialog, Transition } from '@headlessui/react';
import { Loader2, X } from 'lucide-react';
import { Fragment, useCallback, useEffect, useState } from 'react';

import { formatInputFinancingCurrency } from '../utils/inputFinancingHelpers';

import { reviewSubscriptionForInputFinancing } from '@/services/organization/input-financing/inputfinancing.service';
import type { ReviewSubscriptionForInputFinancingResponse } from '@/services/organization/input-financing/inputfinancing.service.types';
import { getApiErrorMessage } from '@/utils/getApiErrorMessage';
import { useAppSelector } from '@/hooks';
import { selectCurrentLoggedInUserRole } from '@/states/slices/authReducer';

export interface ReviewSubscriptionModalProps {
  isOpen: boolean;
  businessCode: string | null;
  organizationCode: string | null;
  subscriptionId: number | null;
  subscriberName?: string;
  onClose: () => void;
}

type ReviewData = NonNullable<ReviewSubscriptionForInputFinancingResponse['data']>;

const SUMMARY_ROW_CLASS = 'flex items-start justify-between gap-4 text-[13px]';

/**
 * Modal that displays subscription review details before or after enrollment.
 */
const ReviewSubscriptionModal: React.FC<ReviewSubscriptionModalProps> = ({
  isOpen,
  businessCode,
  organizationCode,
  subscriptionId,
  subscriberName,
  onClose,
}) => {
  const currentLoggedInUserRole: string = useAppSelector(selectCurrentLoggedInUserRole);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [reviewData, setReviewData] = useState<ReviewData | null>(null);

  const loadReview = useCallback(async (): Promise<void> => {
    if (
      !businessCode ||
      !organizationCode ||
      subscriptionId == null ||
      subscriptionId <= 0
    ) {
      setReviewData(null);
      setError('Invalid subscription.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const response = await reviewSubscriptionForInputFinancing(
        { businessCode, organizationCode, currentLoggedInUserRole },
        subscriptionId,
      );
      if (!response.succeeded || response.data == null) {
        setReviewData(null);
        setError(response.message || 'Unable to load subscription review.');
        return;
      }
      setReviewData(response.data);
    } catch (fetchError) {
      console.error('Failed to load subscription review', fetchError);
      setReviewData(null);
      setError(getApiErrorMessage(fetchError, 'Unable to load subscription review.'));
    } finally {
      setLoading(false);
    }
  }, [businessCode, organizationCode, currentLoggedInUserRole, subscriptionId]);

  useEffect(() => {
    if (!isOpen) {
      setReviewData(null);
      setError(null);
      return;
    }
    void loadReview();
  }, [isOpen, loadReview]);

  const displayName = reviewData?.subscriber.name ?? subscriberName ?? '—';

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
              <Dialog.Panel className="w-full max-w-[560px] overflow-hidden rounded-[16px] bg-white shadow-xl">
                <div className="flex items-center justify-between border-b border-[#efeff3] px-6 py-4">
                  <Dialog.Title className="text-[18px] font-semibold text-[#1e1e1e]">
                    Review Subscription
                  </Dialog.Title>
                  <button
                    type="button"
                    onClick={onClose}
                    className="text-[#7a7a7a] hover:text-[#1e1e1e]"
                    aria-label="Close"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <div className="max-h-[70vh] overflow-y-auto px-6 py-5">
                  {loading ? (
                    <div className="flex items-center justify-center gap-2 py-12 text-[14px] text-[#686868]">
                      <Loader2 className="h-5 w-5 animate-spin" />
                      Loading review…
                    </div>
                  ) : null}

                  {!loading && error ? (
                    <p className="rounded-[12px] border border-[#fecaca] bg-[#fef2f2] px-4 py-3 text-[13px] text-[#b91c1c]">
                      {error}
                    </p>
                  ) : null}

                  {!loading && !error && reviewData ? (
                    <div className="space-y-5">
                      <div>
                        <p className="mb-2 text-[13px] font-medium text-[#686868]">Subscriber</p>
                        <div className="rounded-[12px] border border-[#efeff3] bg-[#fcfcfc] p-4">
                          <p className="text-[15px] font-medium text-[#1e1e1e]">{displayName}</p>
                          <div className="mt-3 space-y-2">
                            <div className={SUMMARY_ROW_CLASS}>
                              <span className="text-[#686868]">Type</span>
                              <span className="font-medium text-[#1e1e1e]">
                                {reviewData.subscriber.type || '—'}
                              </span>
                            </div>
                            <div className={SUMMARY_ROW_CLASS}>
                              <span className="text-[#686868]">Location</span>
                              <span className="font-medium text-[#1e1e1e]">
                                {reviewData.subscriber.location || '—'}
                              </span>
                            </div>
                            <div className={SUMMARY_ROW_CLASS}>
                              <span className="text-[#686868]">Verification</span>
                              <span className="font-medium text-[#1e1e1e]">
                                {reviewData.subscriber.verificationStatus || '—'}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div>
                        <p className="mb-2 text-[13px] font-medium text-[#686868]">Package</p>
                        <div className="rounded-[12px] border border-[#efeff3] bg-[#fcfcfc] p-4">
                          <p className="text-[15px] font-medium text-[#1e1e1e]">
                            {reviewData.package.packageName || '—'}
                          </p>
                          <div className="mt-3 space-y-2">
                            <div className={SUMMARY_ROW_CLASS}>
                              <span className="text-[#686868]">Total Value</span>
                              <span className="font-medium text-[#1e1e1e]">
                                {formatInputFinancingCurrency(reviewData.package.totalValue)}
                              </span>
                            </div>
                            <div className={SUMMARY_ROW_CLASS}>
                              <span className="text-[#686868]">Commitment Required</span>
                              <span className="font-medium text-[#1e1e1e]">
                                {formatInputFinancingCurrency(reviewData.package.commitmentValue)}
                              </span>
                            </div>
                            <div className={SUMMARY_ROW_CLASS}>
                              <span className="text-[#686868]">Repayment Duration</span>
                              <span className="font-medium text-[#1e1e1e]">
                                {reviewData.package.repaymentDuration || '—'}
                              </span>
                            </div>
                            <div className={SUMMARY_ROW_CLASS}>
                              <span className="text-[#686868]">Risk Category</span>
                              <span className="font-medium text-[#1e1e1e]">
                                {reviewData.package.riskCategory || '—'}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : null}
                </div>

                <div className="border-t border-[#efeff3] px-6 py-4">
                  <button
                    type="button"
                    onClick={onClose}
                    className="w-full rounded-[16px] border border-[#059669] bg-[#059669] px-4 py-3 text-[14px] font-medium text-white hover:bg-[#047857]"
                  >
                    Close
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

export default ReviewSubscriptionModal;
