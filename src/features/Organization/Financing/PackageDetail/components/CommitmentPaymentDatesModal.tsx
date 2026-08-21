import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';

import PackageDateRangeModalShell, { FIELD_INPUT_CLASS } from './PackageDateRangeModalShell';

import {
  mapDateOnlyToIsoDateTime,
  mapIsoDateTimeToDateOnly,
} from '@/features/shared/InputFinancing/utils/inputFinancingHelpers';
import { useAppSelector } from '@/hooks';
import { updateInputPackageFinancial } from '@/services/organization/input-financing/inputfinancing.service';
import { selectBusinessCode } from '@/states/slices/businessReducer';
import { getApiErrorMessage } from '@/utils/getApiErrorMessage';

export interface CommitmentPaymentDatesModalProps {
  isOpen: boolean;
  onClose: () => void;
  packageId: number;
  /** Existing commitment payment start date from package detail */
  initialStartDate: string | undefined;
  /** Existing commitment payment end date from package detail */
  initialEndDate: string | undefined;
  onSuccess: () => void;
}

/**
 * Modal to set commitment payment start and end dates for an input financing package.
 */
const CommitmentPaymentDatesModal: React.FC<CommitmentPaymentDatesModalProps> = ({
  isOpen,
  onClose,
  packageId,
  initialStartDate,
  initialEndDate,
  onSuccess,
}) => {
  const businessCode = useAppSelector(selectBusinessCode);
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    setStartDate(mapIsoDateTimeToDateOnly(initialStartDate));
    setEndDate(mapIsoDateTimeToDateOnly(initialEndDate));
  }, [isOpen, initialStartDate, initialEndDate]);

  const handleSave = async (): Promise<void> => {
    if (!businessCode) {
      toast.error('Business code is missing.');
      return;
    }
    if (!startDate.trim() || !endDate.trim()) {
      toast.error('Please select both start and end dates.');
      return;
    }
    if (endDate < startDate) {
      toast.error('End date must be on or after the start date.');
      return;
    }

    const commitmentPaymentStartDate = mapDateOnlyToIsoDateTime(startDate);
    const commitmentPaymentEndDate = mapDateOnlyToIsoDateTime(endDate);
    if (!commitmentPaymentStartDate || !commitmentPaymentEndDate) {
      toast.error('Please enter valid dates.');
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await updateInputPackageFinancial(
        { businessCode },
        packageId,
        { commitmentPaymentStartDate, commitmentPaymentEndDate },
      );
      if (!response.succeeded) {
        toast.error(response.message || 'Failed to update commitment payment dates.');
        return;
      }
      toast.success(response.message || 'Commitment payment dates updated.');
      onSuccess();
      onClose();
    } catch (error) {
      console.error('Failed to update commitment payment dates', error);
      toast.error(getApiErrorMessage(error, 'Failed to update commitment payment dates.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <PackageDateRangeModalShell
      isOpen={isOpen}
      onClose={onClose}
      title="Commitment Payment Dates"
      description="Set the start and end dates for commitment (equity) payments on this package."
      isSubmitting={isSubmitting}
      onSave={() => void handleSave()}
      saveLabel={isSubmitting ? 'Saving…' : 'Save Dates'}
    >
      <div>
        <label className="mb-1 block text-[13px] text-[#686868]" htmlFor="commitment-payment-start">
          Start Date
        </label>
        <input
          id="commitment-payment-start"
          type="date"
          value={startDate}
          onChange={(event) => setStartDate(event.target.value)}
          className={FIELD_INPUT_CLASS}
        />
      </div>
      <div>
        <label className="mb-1 block text-[13px] text-[#686868]" htmlFor="commitment-payment-end">
          End Date
        </label>
        <input
          id="commitment-payment-end"
          type="date"
          value={endDate}
          onChange={(event) => setEndDate(event.target.value)}
          className={FIELD_INPUT_CLASS}
        />
      </div>
    </PackageDateRangeModalShell>
  );
};

export default CommitmentPaymentDatesModal;
