import { Bell, Flag } from 'lucide-react';
import React, { useCallback, useState } from 'react';

import { OUTLINE_ACTION_CLASS } from '../components/subscriberDetailActionStyles';
import SubscriberDetailHeaderCard from '../components/SubscriberDetailHeaderCard';
import SubscriberDetailTabbedSection from '../components/SubscriberDetailTabbedSection';
import type { OrganizationStatusDetailPageProps } from '../types/subscriberDetailTypes';

import EscalateCaseModal from '@/features/shared/InputFinancing/components/EscalateCaseModal';
import SendRepaymentReminderModal from '@/features/shared/InputFinancing/components/SendRepaymentReminderModal';

/**
 * Organization subscriber detail for active status.
 * Header actions: Send Reminder (repayment) and Escalate Case.
 */
const ActiveSubscriberDetailPage: React.FC<OrganizationStatusDetailPageProps> = ({
  detail,
  detailContext,
  statusConfig,
}) => {
  const { subscriberName, packageName, businessCode, organizationCode, subscriptionId } =
    detailContext;

  const [isReminderModalOpen, setIsReminderModalOpen] = useState<boolean>(false);
  const [isEscalateModalOpen, setIsEscalateModalOpen] = useState<boolean>(false);

  const openReminderModal = useCallback((): void => {
    setIsReminderModalOpen(true);
  }, []);

  const closeReminderModal = useCallback((): void => {
    setIsReminderModalOpen(false);
  }, []);

  const openEscalateModal = useCallback((): void => {
    setIsEscalateModalOpen(true);
  }, []);

  const closeEscalateModal = useCallback((): void => {
    setIsEscalateModalOpen(false);
  }, []);

  const actions = (
    <>
      <button type="button" onClick={openReminderModal} className={OUTLINE_ACTION_CLASS}>
        <Bell className="h-4 w-4" />
        Send Reminder
      </button>
      <button type="button" onClick={openEscalateModal} className={OUTLINE_ACTION_CLASS}>
        <Flag className="h-4 w-4" />
        Escalate Case
      </button>
    </>
  );

  return (
    <div className="flex flex-col gap-4">
      <SubscriberDetailHeaderCard
        subscriberName={subscriberName}
        detail={detail}
        packageName={packageName}
        metaFields={statusConfig.metaFields}
        actions={actions}
      />

      <SubscriberDetailTabbedSection detail={detail} tabIds={statusConfig.detailTabs} />

      <SendRepaymentReminderModal
        isOpen={isReminderModalOpen}
        businessCode={businessCode}
        organizationCode={organizationCode}
        subscriptionId={subscriptionId}
        onClose={closeReminderModal}
      />

      <EscalateCaseModal isOpen={isEscalateModalOpen} onClose={closeEscalateModal} />
    </div>
  );
};

export default ActiveSubscriberDetailPage;
