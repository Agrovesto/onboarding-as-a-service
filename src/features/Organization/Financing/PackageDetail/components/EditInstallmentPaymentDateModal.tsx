import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';

import { FIELD_INPUT_CLASS } from './PackageDateRangeModalShell';

import Modal from '@/components/ui/modal';
import {
  formatInputFinancingDate,
  mapDateOnlyToIsoDateTime,
  mapIsoDateTimeToDateOnly,
} from '@/features/shared/InputFinancing/utils/inputFinancingHelpers';
import { useAppSelector } from '@/hooks';
import { updatePackageInstallmentDueDate } from '@/services/organization/input-financing/inputfinancing.service';
import { selectBusinessCode } from '@/states/slices/businessReducer';
import { getApiErrorMessage } from '@/utils/getApiErrorMessage';

export interface EditInstallmentPaymentDateModalProps {
  isOpen: boolean;
  onClose: () => void;
  packageId: number;
  installmentNumber: number;
  /** Existing due date from package repayment breakdown */
  initialDueDate: string | undefined;
  onSuccess: () => void;
}

/**
 * Modal to update the due date for a single repayment installment on a package.
 */
const EditInstallmentPaymentDateModal: React.FC<EditInstallmentPaymentDateModalProps> = ({
  isOpen,
  onClose,
  packageId,
  installmentNumber,
  initialDueDate,
  onSuccess,
}) => {
  const businessCode = useAppSelector(selectBusinessCode);
  const [newDueDate, setNewDueDate] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    setNewDueDate('');
  }, [isOpen, initialDueDate]);

  const handleSave = async (): Promise<void> => {
    if (!businessCode) {
      toast.error('Business code is missing.');
      return;
    }
    if (!newDueDate.trim()) {
      toast.error('Please select a new payment date.');
      return;
    }

    const currentDateOnly = mapIsoDateTimeToDateOnly(initialDueDate);
    if (currentDateOnly && newDueDate === currentDateOnly) {
      toast.error('Please choose a different date from the current payment date.');
      return;
    }

    const dueDate = mapDateOnlyToIsoDateTime(newDueDate);
    if (!dueDate) {
      toast.error('Please enter a valid date.');
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await updatePackageInstallmentDueDate(
        { businessCode },
        packageId,
        installmentNumber,
        { dueDate },
      );
      if (!response.succeeded) {
        toast.error(response.message || 'Failed to update payment date.');
        return;
      }
      toast.success(response.message || 'Payment date updated.');
      onSuccess();
      onClose();
    } catch (error) {
      console.error('Failed to update installment payment date', error);
      toast.error(getApiErrorMessage(error, 'Failed to update payment date.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} width="539px">
      <div className="pb-6 pt-4">
        <div className="mb-6 flex flex-col items-center gap-2 text-center px-6">
          <div className="flex items-center justify-center">
            <svg width="71" height="71" viewBox="0 0 71 71" fill="none" xmlns="http://www.w3.org/2000/svg">
              <g filter="url(#filter0_dd_6210_174644)">
                <rect x="7.53223" y="7.5332" width="55" height="55" rx="16" fill="white" />
                <rect x="8.03223" y="8.0332" width="54" height="54" rx="15.5" stroke="#008F62" />
                <path d="M30.3197 37.2457C30.1281 37.054 30.0322 36.8165 30.0322 36.5332C30.0322 36.2499 30.1281 36.0124 30.3197 35.8207C30.5114 35.629 30.7489 35.5332 31.0322 35.5332C31.3156 35.5332 31.5531 35.629 31.7447 35.8207C31.9364 36.0124 32.0322 36.2499 32.0322 36.5332C32.0322 36.8165 31.9364 37.054 31.7447 37.2457C31.5531 37.4374 31.3156 37.5332 31.0322 37.5332C30.7489 37.5332 30.5114 37.4374 30.3197 37.2457ZM34.3197 37.2457C34.1281 37.054 34.0322 36.8165 34.0322 36.5332C34.0322 36.2499 34.1281 36.0124 34.3197 35.8207C34.5114 35.629 34.7489 35.5332 35.0322 35.5332C35.3156 35.5332 35.5531 35.629 35.7447 35.8207C35.9364 36.0124 36.0322 36.2499 36.0322 36.5332C36.0322 36.8165 35.9364 37.054 35.7447 37.2457C35.5531 37.4374 35.3156 37.5332 35.0322 37.5332C34.7489 37.5332 34.5114 37.4374 34.3197 37.2457ZM38.3197 37.2457C38.1281 37.054 38.0322 36.8165 38.0322 36.5332C38.0322 36.2499 38.1281 36.0124 38.3197 35.8207C38.5114 35.629 38.7489 35.5332 39.0322 35.5332C39.3156 35.5332 39.5531 35.629 39.7447 35.8207C39.9364 36.0124 40.0322 36.2499 40.0322 36.5332C40.0322 36.8165 39.9364 37.054 39.7447 37.2457C39.5531 37.4374 39.3156 37.5332 39.0322 37.5332C38.7489 37.5332 38.5114 37.4374 38.3197 37.2457ZM28.0322 45.5332C27.4822 45.5332 27.0114 45.3374 26.6197 44.9457C26.2281 44.554 26.0322 44.0832 26.0322 43.5332V29.5332C26.0322 28.9832 26.2281 28.5124 26.6197 28.1207C27.0114 27.729 27.4822 27.5332 28.0322 27.5332H29.0322V25.5332H31.0322V27.5332H39.0322V25.5332H41.0322V27.5332H42.0322C42.5822 27.5332 43.0531 27.729 43.4447 28.1207C43.8364 28.5124 44.0322 28.9832 44.0322 29.5332V43.5332C44.0322 44.0832 43.8364 44.554 43.4447 44.9457C43.0531 45.3374 42.5822 45.5332 42.0322 45.5332H28.0322ZM28.0322 43.5332H42.0322V33.5332H28.0322V43.5332Z" fill="#059669" />
              </g>
              <defs>
                <filter id="filter0_dd_6210_174644" x="-0.000108719" y="0.000867844" width="70.0647" height="70.0647" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB">
                  <feFlood flood-opacity="0" result="BackgroundImageFix" />
                  <feColorMatrix in="SourceAlpha" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0" result="hardAlpha" />
                  <feMorphology radius="7.53234" operator="dilate" in="SourceAlpha" result="effect1_dropShadow_6210_174644" />
                  <feOffset />
                  <feComposite in2="hardAlpha" operator="out" />
                  <feColorMatrix type="matrix" values="0 0 0 0 0.133333 0 0 0 0 1 0 0 0 0 0.725556 0 0 0 0.05 0" />
                  <feBlend mode="normal" in2="BackgroundImageFix" result="effect1_dropShadow_6210_174644" />
                  <feColorMatrix in="SourceAlpha" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0" result="hardAlpha" />
                  <feOffset />
                  <feGaussianBlur stdDeviation="2" />
                  <feComposite in2="hardAlpha" operator="out" />
                  <feColorMatrix type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0.1 0" />
                  <feBlend mode="normal" in2="effect1_dropShadow_6210_174644" result="effect2_dropShadow_6210_174644" />
                  <feBlend mode="normal" in="SourceGraphic" in2="effect2_dropShadow_6210_174644" result="shape" />
                </filter>
              </defs>
            </svg>

          </div>
          <h2 className="text-[18px] font-semibold text-[#1e1e1e]">Edit Payment Date</h2>
          <p className="text-[13px] text-[#686868]">
            Update the payment due date for this input financing package. The new date will be used
            as the expected payment deadline for the subscriber.
          </p>
        </div>

        <div className="space-y-4 border-y border-[#efeff3] bg-[#FCFCFC] px-6 py-6">
          <div className="bg-[#F5F5F5] flex items-center justify-between rounded-[10px] border border-[#e4e4e6] bg-white px-4 py-3">
            <span className="text-[13px] text-[#686868]">Current Payment Date</span>
            <span className="text-[13px] font-medium text-[#686868]">
              {formatInputFinancingDate(initialDueDate)}
            </span>
          </div>
          <div>
            <label className="mb-1 block text-[13px] text-[#686868]" htmlFor="new-payment-date">
              New Payment Date
            </label>
            <input
              id="new-payment-date"
              type="date"
              value={newDueDate}
              onChange={(event) => setNewDueDate(event.target.value)}
              className={FIELD_INPUT_CLASS}
            />
          </div>
        </div>

        <div className="mt-6 flex gap-3 px-6">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="flex-1 rounded-[16px] border border-[#e4e4e6] bg-white px-4 py-2.5 text-[14px] font-medium text-[#686868] hover:bg-[#fafafa] disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void handleSave()}
            disabled={isSubmitting}
            className="flex-1 rounded-[16px] border border-[#059669] bg-[#059669] px-4 py-2.5 text-[14px] font-medium text-white hover:bg-[#047857] disabled:opacity-50"
          >
            {isSubmitting ? 'Saving…' : 'Save Changes'}
          </button>
        </div>
      </div>
    </Modal>
  );
};

export default EditInstallmentPaymentDateModal;
