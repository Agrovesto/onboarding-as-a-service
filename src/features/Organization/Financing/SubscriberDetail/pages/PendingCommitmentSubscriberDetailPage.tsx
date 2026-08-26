import { Bell } from 'lucide-react';
import React, { useState } from 'react';

import { CollectCommitmentActionIcon } from '../components/subscriberDetailActionIcons';
import {
  OUTLINE_ACTION_CLASS,
  PRIMARY_ACTION_CLASS,
} from '../components/subscriberDetailActionStyles';
import SubscriberDetailHeaderCard from '../components/SubscriberDetailHeaderCard';
import SubscriberDetailTabbedSection from '../components/SubscriberDetailTabbedSection';
import { usePendingCommitmentOrgActions } from '../hooks/usePendingCommitmentOrgActions';
import type { OrganizationStatusDetailPageProps } from '../types/subscriberDetailTypes';

import UploadCommissionLetterModal from '@/features/Agent/Financing/components/UploadCommissionLetterModal';
import InitiateCommitmentPaymentModal from '@/features/shared/InputFinancing/components/InitiateCommitmentPaymentModal';
import PendingCommitmentMoreMenu from '@/features/shared/InputFinancing/components/PendingCommitmentMoreMenu';

/**
 * Organization subscriber detail for pending-commitment status.
 * Header actions match agent pending-commitment (Collect Commitment + More) plus Remind.
 */
const PendingCommitmentSubscriberDetailPage: React.FC<OrganizationStatusDetailPageProps> = ({
  detail,
  detailContext,
  statusConfig,
}) => {
  const {
    subscriberName,
    packageName,
    businessCode,
    organizationCode,
    subscriptionId,
    subscriberUserId,
    loadDetail,
  } = detailContext;

  const {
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
  } = usePendingCommitmentOrgActions({
    businessCode,
    organizationCode,
    subscriptionId,
  });

  const [documentsRefreshKey, setDocumentsRefreshKey] = useState<number>(0);

  const actions = (
    <>
      <button type="button" onClick={openPaymentModal} className={PRIMARY_ACTION_CLASS}>
        <CollectCommitmentActionIcon />
        Collect Commitment
      </button>
      <PendingCommitmentMoreMenu
        isDownloadingLetter={isDownloadingLetter}
        isDownloadingInvoice={isDownloadingInvoice}
        onUploadCommissionLetter={handleUploadCommissionLetter}
        onDownloadCommissionLetter={() => void handleDownloadCommissionLetter()}
        onPaymentInvoice={() => void handlePaymentInvoice()}
      />
      <button
        type="button"
        onClick={() => void handleSendReminder()}
        disabled={isSendingReminder}
        className={OUTLINE_ACTION_CLASS}
      >
        <Bell className="h-4 w-4" />
        {isSendingReminder ? 'Sending…' : 'Remind'}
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

      <SubscriberDetailTabbedSection
        detail={detail}
        tabIds={statusConfig.detailTabs}
        documentsContext={{ businessCode, organizationCode, subscriptionId }}
        documentsRefreshKey={documentsRefreshKey}
      />

      <InitiateCommitmentPaymentModal
        isOpen={isPaymentModalOpen}
        businessCode={businessCode}
        organizationCode={organizationCode === '' ? null : organizationCode}
        subscriptionId={subscriptionId}
        subscriberUserId={subscriberUserId || null}
        subscriberName={subscriberName}
        packageName={packageName}
        totalCommitmentRequired={detail.financingSnapshot.commitmentAmountRequired}
        amountPaidSoFar={detail.financingSnapshot.commitmentPaid}
        outstandingBalance={detail.financingSnapshot.commitmentOutstandingBalance}
        onClose={closePaymentModal}
        onSuccess={() => void loadDetail()}
      />

      <UploadCommissionLetterModal
        isOpen={isUploadLetterModalOpen}
        businessCode={businessCode}
        organizationCode={organizationCode}
        subscriptionId={subscriptionId}
        onClose={closeUploadLetterModal}
        onSuccess={() => {
          setDocumentsRefreshKey((previous) => previous + 1);
          void loadDetail();
        }}
      />
    </div>
  );
};

export default PendingCommitmentSubscriberDetailPage;
