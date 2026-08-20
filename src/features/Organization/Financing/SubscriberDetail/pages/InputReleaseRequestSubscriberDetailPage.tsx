import React from 'react';

import ApproveInputReleaseRequestModal from '../components/ApproveInputReleaseRequestModal';
import DeclineInputReleaseRequestModal from '../components/DeclineInputReleaseRequestModal';
import {
  PRIMARY_ACTION_CLASS,
  REJECT_ACTION_CLASS,
} from '../components/subscriberDetailActionStyles';
import SubscriberDetailHeaderCard from '../components/SubscriberDetailHeaderCard';
import SubscriberDetailTabbedSection from '../components/SubscriberDetailTabbedSection';
import { useInputReleaseRequestActions } from '../hooks/useInputReleaseRequestActions';
import type { OrganizationStatusDetailPageProps } from '../types/subscriberDetailTypes';

/**
 * Organization subscriber detail for input release request review.
 */
const InputReleaseRequestSubscriberDetailPage: React.FC<OrganizationStatusDetailPageProps> = ({
  detail,
  detailContext,
  statusConfig,
}) => {
  const { subscriberName, packageName, businessCode, organizationCode, subscriptionId, subscriberUserId } =
    detailContext;

  const {
    isSubmitting,
    isApproveModalOpen,
    isDeclineModalOpen,
    openApproveModal,
    openDeclineModal,
    closeApproveModal,
    closeDeclineModal,
    handleApprove,
    handleDecline,
  } = useInputReleaseRequestActions({
    businessCode,
    organizationCode,
    subscriptionId,
    subscriberUserId,
  });

  const actions = (
    <>
      <button
        type="button"
        onClick={openDeclineModal}
        disabled={isSubmitting}
        className={REJECT_ACTION_CLASS}
      >
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden>
          <path
            d="M14.6663 8.00065C14.6663 4.31875 11.6815 1.33398 7.99967 1.33398C4.31777 1.33398 1.33301 4.31875 1.33301 8.00065C1.33301 11.6825 4.31777 14.6673 7.99967 14.6673C11.6815 14.6673 14.6663 11.6825 14.6663 8.00065Z"
            stroke="#FF383C"
            strokeWidth="0.866667"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M9.9996 10L6 6M6.00043 10L10 6"
            stroke="#FF383C"
            strokeWidth="0.866667"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        Decline Request
      </button>
      <button
        type="button"
        onClick={openApproveModal}
        disabled={isSubmitting}
        className={PRIMARY_ACTION_CLASS}
      >
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden>
          <path
            d="M14.6663 8.00065C14.6663 4.31875 11.6815 1.33398 7.99967 1.33398C4.31777 1.33398 1.33301 4.31875 1.33301 8.00065C1.33301 11.6825 4.31777 14.6673 7.99967 14.6673C11.6815 14.6673 14.6663 11.6825 14.6663 8.00065Z"
            stroke="white"
            strokeWidth="0.866667"
          />
          <path
            d="M5.33301 8.33333L6.99967 10L10.6663 6"
            stroke="white"
            strokeWidth="0.866667"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        Approve Input Release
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

      <ApproveInputReleaseRequestModal
        isOpen={isApproveModalOpen}
        isSubmitting={isSubmitting}
        onClose={closeApproveModal}
        onConfirm={() => void handleApprove()}
      />

      <DeclineInputReleaseRequestModal
        isOpen={isDeclineModalOpen}
        isSubmitting={isSubmitting}
        onClose={closeDeclineModal}
        onConfirm={() => void handleDecline()}
      />
    </div>
  );
};

export default InputReleaseRequestSubscriberDetailPage;
