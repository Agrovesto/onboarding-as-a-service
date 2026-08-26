import { useCallback, useState } from 'react';
import toast from 'react-hot-toast';

import type { OrganizationSubscriberDetailContext } from '../types/subscriberDetailTypes';

import { sendCommitmentReminderForInputFinancing } from '@/services/organization/input-financing/inputfinancing.service';
import { getApiErrorMessage } from '@/utils/getApiErrorMessage';
import { useAppSelector } from '@/hooks';
import { selectCurrentLoggedInUserRole } from '@/states/slices/authReducer';

type UseDefaultSubscriberActionsParams = Pick<
  OrganizationSubscriberDetailContext,
  'businessCode' | 'organizationCode' | 'subscriptionId'
>;

type UseDefaultSubscriberActionsResult = {
  isSendingReminder: boolean;
  handleSendReminder: () => Promise<void>;
  handleEscalateCase: () => void;
};

/**
 * Reminder and escalate actions for completed/defaulted subscribers.
 *
 * @param params - Business context and subscription identifier.
 * @returns Action handlers and loading state.
 */
export const useDefaultSubscriberActions = (
  params: UseDefaultSubscriberActionsParams,
): UseDefaultSubscriberActionsResult => {
  const { businessCode, organizationCode, subscriptionId } = params;
  const currentLoggedInUserRole: string = useAppSelector(selectCurrentLoggedInUserRole);

  const [isSendingReminder, setIsSendingReminder] = useState<boolean>(false);

  const handleSendReminder = useCallback(async (): Promise<void> => {
    if (
      !businessCode ||
      !organizationCode ||
      !Number.isFinite(subscriptionId) ||
      subscriptionId <= 0
    ) {
      return;
    }
    if (isSendingReminder) return;

    setIsSendingReminder(true);
    try {
      const response = await sendCommitmentReminderForInputFinancing(
        { businessCode, organizationCode, currentLoggedInUserRole },
        subscriptionId,
      );
      if (!response.succeeded) {
        toast.error(response.message || 'Failed to send reminder.');
        return;
      }
      toast.success(response.message || 'Reminder sent.');
    } catch (sendError) {
      console.error('Failed to send reminder', sendError);
      toast.error(getApiErrorMessage(sendError, 'Failed to send reminder.'));
    } finally {
      setIsSendingReminder(false);
    }
  }, [businessCode, organizationCode, currentLoggedInUserRole, isSendingReminder, subscriptionId]);

  const handleEscalateCase = useCallback((): void => {
    toast('Escalate case is not available yet.');
  }, []);

  return {
    isSendingReminder,
    handleSendReminder,
    handleEscalateCase,
  };
};
