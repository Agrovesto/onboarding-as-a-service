import React from 'react';

import {
  OUTLINE_ACTION_CLASS,
  PRIMARY_ACTION_CLASS,
  REJECT_ACTION_CLASS,
} from '../components/subscriberDetailActionStyles';
import SubscriberDetailHeaderCard from '../components/SubscriberDetailHeaderCard';
import { useApproveRejectSubscription } from '../hooks/useApproveRejectSubscription';
import PendingApprovalFinancingOverview from '../tabs/PendingApprovalFinancingOverview';
import type { OrganizationStatusDetailPageProps } from '../types/subscriberDetailTypes';

import RejectSubscriptionModal from '@/features/shared/InputFinancing/components/RejectSubscriptionModal';

/**
 * Organization subscriber detail for pending-approval status.
 */
const PendingApprovalSubscriberDetailPage: React.FC<OrganizationStatusDetailPageProps> = ({
  detail,
  detailContext,
  statusConfig,
}) => {
  const { subscriberName, packageName, businessCode, organizationCode, subscriptionId, subscriberUserId } =
    detailContext;

  const {
    isApprovingOrRejecting,
    isDownloadingLetter,
    isRejectModalOpen,
    setIsRejectModalOpen,
    handleDownloadCommissionLetter,
    handleApprove,
    handleReject,
  } = useApproveRejectSubscription({
    businessCode,
    organizationCode,
    subscriptionId,
    subscriberUserId,
  });

  const actions = (
    <>
      <button
        type="button"
        onClick={() => void handleDownloadCommissionLetter()}
        disabled={isDownloadingLetter || isApprovingOrRejecting}
        className={OUTLINE_ACTION_CLASS}
      >
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M10.9605 14.2319L11.3286 13.7717C11.6521 13.3674 12.339 13.4 12.6123 13.8325C12.9409 14.353 13.7528 14.2495 13.9779 13.7708C13.9897 13.7459 13.9603 13.8082 13.9854 13.5928C14.0104 13.3774 14 13.3282 13.9791 13.2299L12.6971 7.17607C12.3749 5.65463 12.2137 4.89391 11.6595 4.44695C11.1054 4 10.3232 4 8.75893 4H7.24107C5.67678 4 4.89463 4 4.34044 4.44695C3.78625 4.89391 3.62514 5.65463 3.30293 7.17607L2.02087 13.2299C2.00003 13.3282 1.98961 13.3774 2.01463 13.5928C2.03964 13.8082 2.01036 13.7459 2.02207 13.7708C2.24723 14.2495 3.05904 14.353 3.38777 13.8325C3.66101 13.4 4.34791 13.3674 4.67139 13.7717L5.03956 14.2319C5.50343 14.8116 6.47213 14.8116 6.936 14.2319L6.99387 14.1595C7.48607 13.5443 8.51393 13.5443 9.00613 14.1595L9.064 14.2319C9.52787 14.8116 10.4966 14.8116 10.9605 14.2319Z" stroke="#686868" strokeWidth="0.866667" strokeLinejoin="round" />
          <path d="M1.65525 6.33398C1.26504 5.92864 1.3385 5.4066 1.3385 4.10182C1.3385 2.79705 1.3385 2.14466 1.72871 1.73932C2.11892 1.33398 2.74694 1.33398 4.00299 1.33398H11.9965C13.2525 1.33398 13.8805 1.33398 14.2707 1.73932C14.6609 2.14466 14.6609 2.79705 14.6609 4.10182C14.6609 5.4066 14.7339 5.92864 14.3437 6.33398" stroke="#686868" strokeWidth="0.866667" strokeLinecap="round" />
          <path d="M8 6.66602H6" stroke="#686868" strokeWidth="0.866667" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M9.33301 9.33398H5.33301" stroke="#686868" strokeWidth="0.866667" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        Download Commission Letter
      </button>
      <button
        type="button"
        onClick={() => setIsRejectModalOpen(true)}
        disabled={isApprovingOrRejecting}
        className={REJECT_ACTION_CLASS}
      >
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M14.6663 8.00065C14.6663 4.31875 11.6815 1.33398 7.99967 1.33398C4.31777 1.33398 1.33301 4.31875 1.33301 8.00065C1.33301 11.6825 4.31777 14.6673 7.99967 14.6673C11.6815 14.6673 14.6663 11.6825 14.6663 8.00065Z" stroke="#FF383C" strokeWidth="0.866667" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M9.9996 10L6 6M6.00043 10L10 6" stroke="#FF383C" strokeWidth="0.866667" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        Reject
      </button>
      <button
        type="button"
        onClick={() => void handleApprove()}
        disabled={isApprovingOrRejecting}
        className={PRIMARY_ACTION_CLASS}
      >
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M14.6663 8.00065C14.6663 4.31875 11.6815 1.33398 7.99967 1.33398C4.31777 1.33398 1.33301 4.31875 1.33301 8.00065C1.33301 11.6825 4.31777 14.6673 7.99967 14.6673C11.6815 14.6673 14.6663 11.6825 14.6663 8.00065Z" stroke="white" strokeWidth="0.866667" />
          <path d="M5.33301 8.33333L6.99967 10L10.6663 6" stroke="white" strokeWidth="0.866667" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        {isApprovingOrRejecting ? 'Approving...' : 'Approve'}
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

      <PendingApprovalFinancingOverview packageData={detail.package} />

      <RejectSubscriptionModal
        isOpen={isRejectModalOpen}
        subscriberName={subscriberName}
        isSubmitting={isApprovingOrRejecting}
        onCancel={() => setIsRejectModalOpen(false)}
        onConfirm={(rejectionReason) => void handleReject(rejectionReason)}
      />
    </div>
  );
};

export default PendingApprovalSubscriberDetailPage;
