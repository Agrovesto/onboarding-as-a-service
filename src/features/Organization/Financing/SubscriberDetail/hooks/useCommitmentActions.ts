import { useCallback, useState } from 'react';
import toast from 'react-hot-toast';

import type { OrganizationSubscriberDetailContext } from '../types/subscriberDetailTypes';

import { sendCommitmentReminderForInputFinancing } from '@/services/organization/input-financing/inputfinancing.service';
import { getApiErrorMessage } from '@/utils/getApiErrorMessage';
import { useAppSelector } from '@/hooks';
import { selectCurrentLoggedInUserRole } from '@/states/slices/authReducer';

type UseCommitmentActionsParams = Pick<
  OrganizationSubscriberDetailContext,
  'businessCode' | 'organizationCode' | 'subscriptionId'
>;

type UseCommitmentActionsResult = {
  isSendingReminder: boolean;
  handleSendReminder: () => Promise<void>;
};

/**
 * Reminder action for organization pending-commitment subscriber detail.
 *
 * @param params - Business context and subscription identifier.
 * @returns Reminder handler and loading state.
 */
export const useCommitmentActions = (
  params: UseCommitmentActionsParams,
): UseCommitmentActionsResult => {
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

  return {
    isSendingReminder,
    handleSendReminder,
  };
};
