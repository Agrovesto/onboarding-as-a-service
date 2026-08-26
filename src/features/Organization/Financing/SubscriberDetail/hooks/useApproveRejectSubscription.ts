import { useCallback, useState } from 'react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';

import type { OrganizationSubscriberDetailContext } from '../types/subscriberDetailTypes';

import { useInputFinancingContext } from '@/features/shared/InputFinancing/config/InputFinancingContext';
import { downloadInputFinancingLetter } from '@/features/shared/InputFinancing/utils/downloadInputFinancingLetter';
import { SUBSCRIPTION_APPROVAL_STATE } from '@/features/shared/InputFinancing/utils/inputFinancingHelpers';
import { approveSubscriberForInputFinancing } from '@/services/organization/input-financing/inputfinancing.service';
import { getApiErrorMessage } from '@/utils/getApiErrorMessage';
import { useAppSelector } from '@/hooks';
import { selectCurrentLoggedInUserRole } from '@/states/slices/authReducer';

type UseApproveRejectSubscriptionParams = Pick<
  OrganizationSubscriberDetailContext,
  'businessCode' | 'organizationCode' | 'subscriptionId' | 'subscriberUserId'
>;

type UseApproveRejectSubscriptionResult = {
  isApprovingOrRejecting: boolean;
  isDownloadingLetter: boolean;
  isRejectModalOpen: boolean;
  setIsRejectModalOpen: (open: boolean) => void;
  handleDownloadCommissionLetter: () => Promise<void>;
  handleApprove: () => Promise<void>;
  handleReject: (rejectionReason: string) => Promise<void>;
};

/**
 * Approve, reject, and commission letter actions for pending-approval subscribers.
 *
 * @param params - Business context and subscription identifiers.
 * @returns Action handlers and loading/modal state.
 */
export const useApproveRejectSubscription = (
  params: UseApproveRejectSubscriptionParams,
): UseApproveRejectSubscriptionResult => {
  const { businessCode, organizationCode, subscriptionId, subscriberUserId } = params;
  const currentLoggedInUserRole: string = useAppSelector(selectCurrentLoggedInUserRole);
  const { getListPath } = useInputFinancingContext();
  const navigate = useNavigate();

  const [isApprovingOrRejecting, setIsApprovingOrRejecting] = useState<boolean>(false);
  const [isDownloadingLetter, setIsDownloadingLetter] = useState<boolean>(false);
  const [isRejectModalOpen, setIsRejectModalOpen] = useState<boolean>(false);

  const handleDownloadCommissionLetter = useCallback(async (): Promise<void> => {
    if (
      !businessCode ||
      !organizationCode ||
      !Number.isFinite(subscriptionId) ||
      subscriptionId <= 0
    ) {
      return;
    }
    if (isDownloadingLetter) return;

    setIsDownloadingLetter(true);
    try {
      await downloadInputFinancingLetter({
        businessCode,
        organizationCode,
        currentLoggedInUserRole,
        subscriptionId,
        letterType: 'commission',
      });
      toast.success('Letter downloaded.');
    } catch (downloadError) {
      console.error('Failed to download letter', downloadError);
      toast.error(
        downloadError instanceof Error ? downloadError.message : 'Failed to download letter.',
      );
    } finally {
      setIsDownloadingLetter(false);
    }
  }, [businessCode, organizationCode, currentLoggedInUserRole, isDownloadingLetter, subscriptionId]);

  const handleApproveOrReject = useCallback(
    async (approvalState: number, rejectionReason: string): Promise<void> => {
      if (
        !businessCode ||
        !organizationCode ||
        !Number.isFinite(subscriptionId) ||
        subscriptionId <= 0
      ) {
        return;
      }
      if (!subscriberUserId) {
        toast.error(
          'Missing subscriber identifier. Please return to the subscribers list and try again.',
        );
        return;
      }
      if (isApprovingOrRejecting) return;

      setIsApprovingOrRejecting(true);
      try {
        const response = await approveSubscriberForInputFinancing(
          { businessCode, organizationCode, currentLoggedInUserRole },
          subscriptionId,
          subscriberUserId,
          { approvalState, rejectionReason },
        );
        if (!response.succeeded) {
          toast.error(response.message || 'Unable to update subscription approval.');
          return;
        }

        toast.success(response.message || 'Subscription review updated.');
        void navigate(getListPath());
      } catch (approvalError) {
        console.error('Failed to update subscription approval', approvalError);
        toast.error(getApiErrorMessage(approvalError, 'Unable to update subscription approval.'));
      } finally {
        setIsApprovingOrRejecting(false);
      }
    },
    [
      businessCode,
      organizationCode,
      currentLoggedInUserRole,
      subscriptionId,
      subscriberUserId,
      isApprovingOrRejecting,
      navigate,
      getListPath,
    ],
  );

  const handleApprove = useCallback(async (): Promise<void> => {
    await handleApproveOrReject(SUBSCRIPTION_APPROVAL_STATE.APPROVED, '');
  }, [handleApproveOrReject]);

  const handleReject = useCallback(
    async (rejectionReason: string): Promise<void> => {
      await handleApproveOrReject(SUBSCRIPTION_APPROVAL_STATE.REJECTED, rejectionReason);
      setIsRejectModalOpen(false);
    },
    [handleApproveOrReject],
  );

  return {
    isApprovingOrRejecting,
    isDownloadingLetter,
    isRejectModalOpen,
    setIsRejectModalOpen,
    handleDownloadCommissionLetter,
    handleApprove,
    handleReject,
  };
};
