import { useCallback, useState } from 'react';
import toast from 'react-hot-toast';

import type { OrganizationSubscriberDetailContext } from '../types/subscriberDetailTypes';

import { useCommitmentActions } from './useCommitmentActions';

import { downloadInputFinancingLetter } from '@/features/shared/InputFinancing/utils/downloadInputFinancingLetter';
import { useAppSelector } from '@/hooks';
import { selectCurrentLoggedInUserRole } from '@/states/slices/authReducer';

type UsePendingCommitmentOrgActionsParams = Pick<
  OrganizationSubscriberDetailContext,
  'businessCode' | 'organizationCode' | 'subscriptionId'
>;

type UsePendingCommitmentOrgActionsResult = {
  isSendingReminder: boolean;
  handleSendReminder: () => Promise<void>;
  isDownloadingLetter: boolean;
  isDownloadingInvoice: boolean;
  isUploadLetterModalOpen: boolean;
  isPaymentModalOpen: boolean;
  handleDownloadCommissionLetter: () => Promise<void>;
  handlePaymentInvoice: () => Promise<void>;
  handleUploadCommissionLetter: () => void;
  closeUploadLetterModal: () => void;
  openPaymentModal: () => void;
  closePaymentModal: () => void;
};

/**
 * Collect-commitment, commission-letter, invoice, and reminder handlers for
 * organization pending-commitment subscriber detail.
 *
 * @param params - Business context and subscription identifier.
 * @returns Modal state, download flags, and action handlers.
 */
export const usePendingCommitmentOrgActions = (
  params: UsePendingCommitmentOrgActionsParams,
): UsePendingCommitmentOrgActionsResult => {
  const { businessCode, organizationCode, subscriptionId } = params;
  const currentLoggedInUserRole: string = useAppSelector(selectCurrentLoggedInUserRole);

  const { isSendingReminder, handleSendReminder } = useCommitmentActions(params);

  const [isDownloadingLetter, setIsDownloadingLetter] = useState<boolean>(false);
  const [isDownloadingInvoice, setIsDownloadingInvoice] = useState<boolean>(false);
  const [isUploadLetterModalOpen, setIsUploadLetterModalOpen] = useState<boolean>(false);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState<boolean>(false);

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
      toast.error(
        downloadError instanceof Error ? downloadError.message : 'Failed to download letter.',
      );
    } finally {
      setIsDownloadingLetter(false);
    }
  }, [businessCode, organizationCode, currentLoggedInUserRole, isDownloadingLetter, subscriptionId]);

  const handlePaymentInvoice = useCallback(async (): Promise<void> => {
    if (
      !businessCode ||
      !organizationCode ||
      !Number.isFinite(subscriptionId) ||
      subscriptionId <= 0
    ) {
      return;
    }
    if (isDownloadingInvoice) return;

    setIsDownloadingInvoice(true);
    try {
      await downloadInputFinancingLetter({
        businessCode,
        organizationCode,
        currentLoggedInUserRole,
        subscriptionId,
        letterType: 'payment-receipt',
      });
      toast.success('Payment invoice downloaded.');
    } catch (downloadError) {
      toast.error(
        downloadError instanceof Error
          ? downloadError.message
          : 'Failed to download payment invoice.',
      );
    } finally {
      setIsDownloadingInvoice(false);
    }
  }, [businessCode, organizationCode, currentLoggedInUserRole, isDownloadingInvoice, subscriptionId]);

  const handleUploadCommissionLetter = useCallback((): void => {
    setIsUploadLetterModalOpen(true);
  }, []);

  const closeUploadLetterModal = useCallback((): void => {
    setIsUploadLetterModalOpen(false);
  }, []);

  const openPaymentModal = useCallback((): void => {
    setIsPaymentModalOpen(true);
  }, []);

  const closePaymentModal = useCallback((): void => {
    setIsPaymentModalOpen(false);
  }, []);

  return {
    isSendingReminder,
    handleSendReminder,
    isDownloadingLetter,
    isDownloadingInvoice,
    isUploadLetterModalOpen,
    isPaymentModalOpen,
    handleDownloadCommissionLetter,
    handlePaymentInvoice,
    handleUploadCommissionLetter,
    closeUploadLetterModal,
    openPaymentModal,
    closePaymentModal,
  };
};
