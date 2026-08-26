import { useCallback, useState } from 'react';

export type UseAgentInputReleasedActionsResult = {
  /** Whether the send-repayment-reminder modal is open. */
  isReminderModalOpen: boolean;
  /** Opens the send-repayment-reminder modal. */
  openReminderModal: () => void;
  /** Closes the send-repayment-reminder modal. */
  closeReminderModal: () => void;
  /** Whether the record-repayment modal is open. */
  isRecordRepaymentModalOpen: boolean;
  /** Opens the record-repayment modal. */
  openRecordRepaymentModal: () => void;
  /** Closes the record-repayment modal. */
  closeRecordRepaymentModal: () => void;
  /** Whether the escalate-case modal is open. */
  isEscalateModalOpen: boolean;
  /** Opens the escalate-case modal. */
  openEscalateModal: () => void;
  /** Closes the escalate-case modal. */
  closeEscalateModal: () => void;
};

/**
 * Modal open/close state for Agent subscriber detail actions
 * (Send Reminder, Record Repayment, Escalate Case).
 *
 * @returns Modal visibility flags and open/close handlers.
 */
export const useAgentInputReleasedActions = (): UseAgentInputReleasedActionsResult => {
  const [isReminderModalOpen, setIsReminderModalOpen] = useState<boolean>(false);
  const [isRecordRepaymentModalOpen, setIsRecordRepaymentModalOpen] = useState<boolean>(false);
  const [isEscalateModalOpen, setIsEscalateModalOpen] = useState<boolean>(false);

  const openReminderModal = useCallback((): void => {
    setIsReminderModalOpen(true);
  }, []);

  const closeReminderModal = useCallback((): void => {
    setIsReminderModalOpen(false);
  }, []);

  const openRecordRepaymentModal = useCallback((): void => {
    setIsRecordRepaymentModalOpen(true);
  }, []);

  const closeRecordRepaymentModal = useCallback((): void => {
    setIsRecordRepaymentModalOpen(false);
  }, []);

  const openEscalateModal = useCallback((): void => {
    setIsEscalateModalOpen(true);
  }, []);

  const closeEscalateModal = useCallback((): void => {
    setIsEscalateModalOpen(false);
  }, []);

  return {
    isReminderModalOpen,
    openReminderModal,
    closeReminderModal,
    isRecordRepaymentModalOpen,
    openRecordRepaymentModal,
    closeRecordRepaymentModal,
    isEscalateModalOpen,
    openEscalateModal,
    closeEscalateModal,
  };
};
