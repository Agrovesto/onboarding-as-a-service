import { useCallback, useState } from 'react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';

import type { OrganizationSubscriberDetailContext } from '../types/subscriberDetailTypes';

import { useInputFinancingContext } from '@/features/shared/InputFinancing/config/InputFinancingContext';
import { useAppSelector } from '@/hooks';
import {
  approveInputReleaseRequestForInputFinancing,
  declineInputReleaseRequestForInputFinancing,
} from '@/services/organization/input-financing/inputfinancing.service';
import { selectCurrentLoggedInUserRole } from '@/states/slices/authReducer';
import { ApprovalState } from '@/utils/functions/Enums';
import { getApiErrorMessage } from '@/utils/getApiErrorMessage';

type UseInputReleaseRequestActionsParams = Pick<
  OrganizationSubscriberDetailContext,
  'businessCode' | 'organizationCode' | 'subscriptionId' | 'subscriberUserId'
>;

type UseInputReleaseRequestActionsResult = {
  isSubmitting: boolean;
  isApproveModalOpen: boolean;
  isDeclineModalOpen: boolean;
  openApproveModal: () => void;
  openDeclineModal: () => void;
  closeApproveModal: () => void;
  closeDeclineModal: () => void;
  handleApprove: () => Promise<void>;
  handleDecline: () => Promise<void>;
};

/**
 * Approve and decline handlers for organization input release request detail.
 *
 * @param params - Business context and subscription identifiers.
 * @returns Modal state, loading flag, and action handlers.
 */
export const useInputReleaseRequestActions = (
  params: UseInputReleaseRequestActionsParams,
): UseInputReleaseRequestActionsResult => {
  const { businessCode, organizationCode, subscriptionId, subscriberUserId } = params;
  const currentLoggedInUserRole: string = useAppSelector(selectCurrentLoggedInUserRole);
  const { getListPath } = useInputFinancingContext();
  const navigate = useNavigate();

  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isApproveModalOpen, setIsApproveModalOpen] = useState<boolean>(false);
  const [isDeclineModalOpen, setIsDeclineModalOpen] = useState<boolean>(false);

  const validateContext = useCallback((): boolean => {
    if (
      !businessCode ||
      !organizationCode ||
      !Number.isFinite(subscriptionId) ||
      subscriptionId <= 0
    ) {
      return false;
    }
    if (!subscriberUserId) {
      toast.error(
        'Missing subscriber identifier. Please return to the subscribers list and try again.',
      );
      return false;
    }
    return true;
  }, [businessCode, organizationCode, subscriptionId, subscriberUserId]);

  const handleApprove = useCallback(async (): Promise<void> => {
    if (!validateContext() || isSubmitting) return;

    setIsSubmitting(true);
    try {
      const response = await approveInputReleaseRequestForInputFinancing(
        { businessCode, organizationCode, currentLoggedInUserRole },
        subscriptionId,
        subscriberUserId,
        ApprovalState.Approved,
      );
      if (!response.succeeded) {
        toast.error(response.message || 'Failed to approve input release request.');
        return;
      }
      toast.success(response.message || 'Input release request approved.');
      setIsApproveModalOpen(false);
      void navigate(getListPath());
    } catch (approveError) {
      console.error('Failed to approve input release request', approveError);
      toast.error(getApiErrorMessage(approveError, 'Failed to approve input release request.'));
    } finally {
      setIsSubmitting(false);
    }
  }, [
    businessCode,
    organizationCode,
    currentLoggedInUserRole,
    subscriptionId,
    subscriberUserId,
    isSubmitting,
    validateContext,
    navigate,
    getListPath,
  ]);

  const handleDecline = useCallback(async (): Promise<void> => {
    if (!validateContext() || isSubmitting) return;

    setIsSubmitting(true);
    try {
      const response = await declineInputReleaseRequestForInputFinancing(
        { businessCode, organizationCode, currentLoggedInUserRole },
        subscriptionId,
        subscriberUserId,
        ApprovalState.Rejected,
      );
      if (!response.succeeded) {
        toast.error(response.message || 'Failed to decline input release request.');
        return;
      }
      toast.success(response.message || 'Input release request declined.');
      setIsDeclineModalOpen(false);
      void navigate(getListPath());
    } catch (declineError) {
      console.error('Failed to decline input release request', declineError);
      toast.error(getApiErrorMessage(declineError, 'Failed to decline input release request.'));
    } finally {
      setIsSubmitting(false);
    }
  }, [
    businessCode,
    organizationCode,
    currentLoggedInUserRole,
    subscriptionId,
    subscriberUserId,
    isSubmitting,
    validateContext,
    navigate,
    getListPath,
  ]);

  return {
    isSubmitting,
    isApproveModalOpen,
    isDeclineModalOpen,
    openApproveModal: () => setIsApproveModalOpen(true),
    openDeclineModal: () => setIsDeclineModalOpen(true),
    closeApproveModal: () => setIsApproveModalOpen(false),
    closeDeclineModal: () => setIsDeclineModalOpen(false),
    handleApprove,
    handleDecline,
  };
};
