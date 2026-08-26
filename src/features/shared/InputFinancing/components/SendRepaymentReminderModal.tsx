import { Bell, Loader2 } from 'lucide-react';
import { useState } from 'react';
import toast from 'react-hot-toast';

import Modal from '@/components/ui/modal';
import { useAppSelector } from '@/hooks';
import { sendRepaymentReminderForInputFinancing } from '@/services/organization/input-financing/inputfinancing.service';
import { selectCurrentLoggedInUserRole } from '@/states/slices/authReducer';
import { getApiErrorMessage } from '@/utils/getApiErrorMessage';

export interface SendRepaymentReminderModalProps {
  isOpen: boolean;
  businessCode: string | null;
  organizationCode: string | null;
  subscriptionId: number | null;
  onClose: () => void;
  onSuccess?: () => void;
}

const OUTLINE_BUTTON_CLASS =
  'flex-1 rounded-[16px] border border-[#E8E8E8] px-2 py-4 text-[14px] leading-none text-[#1e1e1e] hover:bg-[#f8f8f8] disabled:cursor-not-allowed disabled:opacity-50';

const PRIMARY_BUTTON_CLASS =
  'flex flex-1 items-center justify-center gap-2 rounded-[16px] border border-[#059669] bg-[#059669] px-2 py-4 text-[14px] leading-none text-white hover:bg-[#047857] disabled:cursor-not-allowed disabled:opacity-50';

/**
 * Confirmation modal to send a repayment reminder to a subscriber.
 */
const SendRepaymentReminderModal: React.FC<SendRepaymentReminderModalProps> = ({
  isOpen,
  businessCode,
  organizationCode,
  subscriptionId,
  onClose,
  onSuccess,
}) => {
  const currentLoggedInUserRole: string = useAppSelector(selectCurrentLoggedInUserRole);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const handleSendReminder = async (): Promise<void> => {
    if (
      !businessCode ||
      !organizationCode ||
      subscriptionId == null ||
      subscriptionId <= 0 ||
      isSubmitting
    ) {
      toast.error('Missing subscription details.');
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await sendRepaymentReminderForInputFinancing(
        { businessCode, organizationCode, currentLoggedInUserRole },
        subscriptionId,
      );
      if (!response.succeeded) {
        toast.error(response.message || 'Failed to send reminder.');
        return;
      }
      toast.success(response.message || 'Repayment reminder sent.');
      onClose();
      onSuccess?.();
    } catch (error) {
      console.error('Failed to send repayment reminder', error);
      toast.error(getApiErrorMessage(error, 'Failed to send reminder.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} width="480px">
      <div className="px-6 pb-6 pt-4">
        <div className="flex flex-col items-center text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-[12px] border border-[#d1fae5] bg-white">
            <Bell className="h-6 w-6 text-[#059669]" />
          </div>
          <h3 className="text-[18px] font-semibold text-[#1e1e1e]">Send Repayment Reminder</h3>
          <p className="mt-2 text-[14px] leading-relaxed text-[#686868]">
            Notify subscriber of outstanding balance and repayment due date
          </p>
        </div>

        <div className="mt-6 flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className={OUTLINE_BUTTON_CLASS}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void handleSendReminder()}
            disabled={isSubmitting}
            className={PRIMARY_BUTTON_CLASS}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Sending…
              </>
            ) : (
              'Send Reminder'
            )}
          </button>
        </div>
      </div>
    </Modal>
  );
};

export default SendRepaymentReminderModal;
