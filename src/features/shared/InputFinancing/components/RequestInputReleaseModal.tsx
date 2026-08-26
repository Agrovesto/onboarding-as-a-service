import { Dialog, Transition } from '@headlessui/react';
import { Loader2, X } from 'lucide-react';
import { Fragment, useMemo, useState } from 'react';
import toast from 'react-hot-toast';

import { formatInputFinancingCurrency } from '@/features/shared/InputFinancing/utils/inputFinancingHelpers';
import { useAppSelector } from '@/hooks';
import { requestReleaseInputForInputFinancing } from '@/services/organization/input-financing/inputfinancing.service';
import { selectCurrentLoggedInUserRole } from '@/states/slices/authReducer';
import { getApiErrorMessage } from '@/utils/getApiErrorMessage';

export interface RequestInputReleaseModalProps {
  isOpen: boolean;
  businessCode: string | null;
  organizationCode: string | null;
  subscriptionId: number | null;
  subscriberUserId: string | null;
  subscriberName?: string;
  packageName?: string;
  packageValue?: number;
  commitmentPaid?: number;
  commitmentRequired?: number;
  onClose: () => void;
  onSuccess?: () => void;
}

interface SummaryRowProps {
  label: string;
  value: string;
}

/**
 * Label/value row inside request-release summary cards.
 */
const SummaryRow: React.FC<SummaryRowProps> = ({ label, value }) => (
  <div className="flex items-center justify-between gap-4">
    <span className="text-[13px] text-[#686868]">{label}</span>
    <span className="text-right text-[13px] text-[#1e1e1e]">{value}</span>
  </div>
);

/**
 * Confirmation modal to request organization input release after commitment is paid.
 * Used by agent and organization Active subscriber detail flows.
 */
const RequestInputReleaseModal: React.FC<RequestInputReleaseModalProps> = ({
  isOpen,
  businessCode,
  organizationCode,
  subscriptionId,
  subscriberUserId,
  subscriberName,
  packageName,
  packageValue = 0,
  commitmentPaid = 0,
  commitmentRequired = 0,
  onClose,
  onSuccess,
}) => {
  const currentLoggedInUserRole: string = useAppSelector(selectCurrentLoggedInUserRole);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const farmerRows = useMemo(
    () => [
      { label: 'Subscriber', value: subscriberName ?? '—' },
      { label: 'Package', value: subscriberUserId ?? '—' },
      { label: 'Package Value', value: formatInputFinancingCurrency(packageValue) },
    ],
    [subscriberName, subscriberUserId, packageValue],
  );

  const handleRequestRelease = async (): Promise<void> => {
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

    setIsSubmitting(true);
    try {
      const response = await requestReleaseInputForInputFinancing(
        { businessCode, organizationCode, currentLoggedInUserRole },
        subscriptionId,
        subscriberUserId,
      );
      if (!response.succeeded) {
        toast.error(response.message || 'Failed to request input release.');
        return;
      }
      toast.success(response.message || 'Input release requested.');
      onClose();
      onSuccess?.();
    } catch (error) {
      console.error('Failed to request input release', error);
      toast.error(getApiErrorMessage(error, 'Failed to request input release.'));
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
              <Dialog.Panel className="w-full max-w-[540px] overflow-hidden rounded-[18px] bg-white shadow-xl">
                <div className="relative border-b border-[#efeff3] px-4 pb-8 pt-8 text-center">
                  <button
                    type="button"
                    onClick={onClose}
                    disabled={isSubmitting}
                    className="absolute right-4 top-4 text-[#7a7a7a] hover:text-[#1e1e1e] disabled:opacity-50"
                    aria-label="Close"
                  >
                    <X className="h-6 w-6" />
                  </button>

                  <div className="mx-auto mb-6 flex items-center justify-center">
                    <svg
                      width="71"
                      height="71"
                      viewBox="0 0 71 71"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                      aria-hidden
                    >
                      <g filter="url(#filter0_dd_request_input_release)">
                        <rect x="7.53125" y="7.53125" width="55" height="55" rx="16" fill="white" />
                        <rect
                          x="8.03125"
                          y="8.03125"
                          width="54"
                          height="54"
                          rx="15.5"
                          stroke="#008F62"
                        />
                        <path
                          d="M34.0312 45.2563V36.1062L26.0312 31.4813V39.5063C26.0312 39.8729 26.1187 40.2063 26.2938 40.5063C26.4688 40.8063 26.7146 41.0479 27.0312 41.2312L34.0312 45.2563ZM36.0312 45.2563L43.0312 41.2312C43.3479 41.0479 43.5938 40.8063 43.7688 40.5063C43.9438 40.2063 44.0312 39.8729 44.0312 39.5063V31.4813L36.0312 36.1062V45.2563ZM40.0063 31.5062L42.9563 29.7812L36.0312 25.8063C35.7146 25.6229 35.3813 25.5312 35.0312 25.5312C34.6813 25.5312 34.3479 25.6229 34.0312 25.8063L32.0563 26.9312L40.0063 31.5062ZM35.0312 34.3813L38.0063 32.6813L30.0813 28.0812L27.0813 29.8063L35.0312 34.3813Z"
                          fill="#059669"
                        />
                      </g>
                      <defs>
                        <filter
                          id="filter0_dd_request_input_release"
                          x="-0.00108528"
                          y="-0.00108528"
                          width="70.0647"
                          height="70.0647"
                          filterUnits="userSpaceOnUse"
                          colorInterpolationFilters="sRGB"
                        >
                          <feFlood floodOpacity="0" result="BackgroundImageFix" />
                          <feColorMatrix
                            in="SourceAlpha"
                            type="matrix"
                            values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"
                            result="hardAlpha"
                          />
                          <feMorphology
                            radius="7.53234"
                            operator="dilate"
                            in="SourceAlpha"
                            result="effect1_dropShadow_request_input_release"
                          />
                          <feOffset />
                          <feComposite in2="hardAlpha" operator="out" />
                          <feColorMatrix
                            type="matrix"
                            values="0 0 0 0 0.133333 0 0 0 0 1 0 0 0 0 0.725556 0 0 0 0.05 0"
                          />
                          <feBlend
                            mode="normal"
                            in2="BackgroundImageFix"
                            result="effect1_dropShadow_request_input_release"
                          />
                          <feColorMatrix
                            in="SourceAlpha"
                            type="matrix"
                            values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"
                            result="hardAlpha"
                          />
                          <feOffset />
                          <feGaussianBlur stdDeviation="2" />
                          <feComposite in2="hardAlpha" operator="out" />
                          <feColorMatrix
                            type="matrix"
                            values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0.1 0"
                          />
                          <feBlend
                            mode="normal"
                            in2="effect1_dropShadow_request_input_release"
                            result="effect2_dropShadow_request_input_release"
                          />
                          <feBlend
                            mode="normal"
                            in="SourceGraphic"
                            in2="effect2_dropShadow_request_input_release"
                            result="shape"
                          />
                        </filter>
                      </defs>
                    </svg>
                  </div>

                  <Dialog.Title className="text-[16px] font-semibold text-[#1e1e1e]">
                    Request Input Release
                  </Dialog.Title>
                  <p className="mt-2 text-[13px] leading-relaxed text-[#686868]">
                    You are about to submit a request to the organization to release the approved
                    input package for this farmer
                  </p>
                </div>

                <div className="flex flex-col gap-4 bg-[#fcfcfc] p-4">
                  <div className="flex flex-col gap-2">
                    <p className="text-[13px] font-semibold text-[#686868]">Farmer Information</p>
                    <div className="flex flex-col gap-4 rounded-[16px] border border-[#efeff3] bg-white p-4">
                      {farmerRows.map((row) => (
                        <SummaryRow key={row.label} label={row.label} value={row.value} />
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-col gap-2">
                    <p className="text-[13px] font-semibold text-[#686868]">Input Package</p>
                    <div className="rounded-[16px] border border-[#efeff3] bg-white p-4">
                      <SummaryRow label="Package" value={packageName ?? '—'} />
                    </div>
                  </div>

                  <div className="flex flex-col gap-2">
                    <p className="text-[13px] font-semibold text-[#686868]">Commitment Status</p>
                    <div className="flex flex-col gap-4 rounded-[16px] border border-[#efeff3] bg-white p-4">
                      <SummaryRow
                        label="Commitment Paid"
                        value={`${formatInputFinancingCurrency(commitmentPaid)} of ${formatInputFinancingCurrency(commitmentRequired)}`}
                      />
                      <div className="flex items-center justify-between gap-4">
                        <span className="text-[13px] text-[#686868]">Status</span>
                        <span className="rounded-[40px] bg-[#16a34a] px-3 py-0.5 text-[13px] text-white">
                          Fully Paid
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex gap-2 border-t border-[#efeff3] bg-white p-4">
                  <button
                    type="button"
                    onClick={onClose}
                    disabled={isSubmitting}
                    className="flex h-10 flex-1 items-center justify-center rounded-[12px] border border-[#E8E8E8] px-4 text-[14px] font-medium text-[#414141] hover:bg-[#f8f8f8] disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleRequestRelease()}
                    disabled={isSubmitting}
                    className="flex flex-1 items-center justify-center gap-2 rounded-[16px] border border-white bg-[#059669] px-4 py-2.5 text-[14px] font-medium text-white hover:bg-[#047857] disabled:opacity-50"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Requesting…
                      </>
                    ) : (
                      'Request Input Release'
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

export default RequestInputReleaseModal;
