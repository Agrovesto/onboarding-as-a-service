import React, { useCallback, useState } from 'react';
import toast from 'react-hot-toast';

import ConfirmInputReleaseModal from '../components/ConfirmInputReleaseModal';
import { ReleaseActionIcon } from '../components/subscriberDetailActionIcons';
import { OUTLINE_ACTION_CLASS } from '../components/subscriberDetailActionStyles';
import SubscriberDetailHeaderCard from '../components/SubscriberDetailHeaderCard';
import SubscriberDetailTabbedSection from '../components/SubscriberDetailTabbedSection';
import type { OrganizationStatusDetailPageProps } from '../types/subscriberDetailTypes';

import RequestInputReleaseModal from '@/features/shared/InputFinancing/components/RequestInputReleaseModal';

/**
 * Organization subscriber detail for active status.
 * Header actions: Request for Input Release and Release inputs.
 */
const ActiveSubscriberDetailPage: React.FC<OrganizationStatusDetailPageProps> = ({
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

  const [isReleaseModalOpen, setIsReleaseModalOpen] = useState<boolean>(false);
  const [isRequestReleaseModalOpen, setIsRequestReleaseModalOpen] = useState<boolean>(false);

  const handleRequestInputRelease = useCallback((): void => {
    if (!subscriberUserId) {
      toast.error(
        'Missing subscriber identifier. Please return to the subscribers list and try again.',
      );
      return;
    }
    setIsRequestReleaseModalOpen(true);
  }, [subscriberUserId]);

  const handleRelease = useCallback((): void => {
    if (!subscriberUserId) {
      toast.error(
        'Missing subscriber identifier. Please return to the subscribers list and try again.',
      );
      return;
    }
    setIsReleaseModalOpen(true);
  }, [subscriberUserId]);

  const actions = (
    <>
      <button type="button" onClick={handleRequestInputRelease} className={OUTLINE_ACTION_CLASS}>
        Request for Input Release
      </button>
      <button type="button" onClick={handleRelease} className={OUTLINE_ACTION_CLASS}>
        <ReleaseActionIcon />
        Release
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

      <RequestInputReleaseModal
        isOpen={isRequestReleaseModalOpen}
        businessCode={businessCode}
        organizationCode={organizationCode === '' ? null : organizationCode}
        subscriptionId={subscriptionId}
        subscriberUserId={subscriberUserId || null}
        subscriberName={subscriberName}
        packageName={packageName}
        packageValue={detail.package?.totalValue ?? detail.financingSnapshot.totalFinancedValue}
        commitmentPaid={detail.financingSnapshot.commitmentPaid}
        commitmentRequired={detail.financingSnapshot.commitmentAmountRequired}
        onClose={() => setIsRequestReleaseModalOpen(false)}
        onSuccess={() => void loadDetail()}
      />

      <ConfirmInputReleaseModal
        isOpen={isReleaseModalOpen}
        businessCode={businessCode}
        organizationCode={organizationCode || null}
        subscriptionId={subscriptionId}
        subscriberUserId={subscriberUserId || null}
        subscriberName={subscriberName}
        packageName={packageName}
        totalFinancedValue={detail.financingSnapshot.totalFinancedValue}
        repaymentDuration={detail.financingSnapshot.repaymentDuration}
        repaymentModel={detail.financingSnapshot.repaymentModel}
        onClose={() => setIsReleaseModalOpen(false)}
        onSuccess={() => void loadDetail()}
      />
    </div>
  );
};

export default ActiveSubscriberDetailPage;
