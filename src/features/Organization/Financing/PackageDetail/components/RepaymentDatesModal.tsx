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

export interface RepaymentDatesModalProps {
  isOpen: boolean;
  onClose: () => void;
  packageId: number;
  /** Existing repayment start date from package detail */
  initialStartDate: string | undefined;
  /** Existing repayment end date from package detail */
  initialEndDate: string | undefined;
  onSuccess: () => void;
}

/**
 * Modal to set repayment (payment) start and end dates for an input financing package.
 * Long backend validation messages are shown inside the modal rather than only in a toast.
 */
const RepaymentDatesModal: React.FC<RepaymentDatesModalProps> = ({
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
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    setStartDate(mapIsoDateTimeToDateOnly(initialStartDate));
    setEndDate(mapIsoDateTimeToDateOnly(initialEndDate));
    setSubmitError(null);
  }, [isOpen, initialStartDate, initialEndDate]);

  const handleSave = async (): Promise<void> => {
    setSubmitError(null);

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

    const repaymentStartDate = mapDateOnlyToIsoDateTime(startDate);
    const repaymentEndDate = mapDateOnlyToIsoDateTime(endDate);
    if (!repaymentStartDate || !repaymentEndDate) {
      toast.error('Please enter valid dates.');
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await updateInputPackageFinancial(
        { businessCode },
        packageId,
        { repaymentStartDate, repaymentEndDate },
      );
      if (!response.succeeded) {
        const message = response.message?.trim() || 'Failed to update repayment dates.';
        setSubmitError(message);
        return;
      }
      toast.success(response.message || 'Repayment dates updated.');
      onSuccess();
      onClose();
    } catch (error) {
      console.error('Failed to update repayment dates', error);
      setSubmitError(getApiErrorMessage(error, 'Failed to update repayment dates.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <PackageDateRangeModalShell
      isOpen={isOpen}
      onClose={onClose}
      title="Repayment Start & End Date"
      description="Set the repayment payment window for this financing package."
      isSubmitting={isSubmitting}
      onSave={() => void handleSave()}
      saveLabel={isSubmitting ? 'Saving…' : 'Save Dates'}
      errorMessage={submitError}
    >
      <div>
        <label className="mb-1 block text-[13px] text-[#686868]" htmlFor="repayment-start">
          Start Date
        </label>
        <input
          id="repayment-start"
          type="date"
          value={startDate}
          onChange={(event) => {
            setSubmitError(null);
            setStartDate(event.target.value);
          }}
          className={FIELD_INPUT_CLASS}
        />
      </div>
      <div>
        <label className="mb-1 block text-[13px] text-[#686868]" htmlFor="repayment-end">
          End Date
        </label>
        <input
          id="repayment-end"
          type="date"
          value={endDate}
          onChange={(event) => {
            setSubmitError(null);
            setEndDate(event.target.value);
          }}
          className={FIELD_INPUT_CLASS}
        />
      </div>
    </PackageDateRangeModalShell>
  );
};

export default RepaymentDatesModal;
