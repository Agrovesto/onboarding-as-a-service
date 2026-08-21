import React, { useMemo } from 'react';

import OrganizationSubscriberDetailShell from './components/OrganizationSubscriberDetailShell';
import { getOrganizationSubscriberDetailConfig } from './config/organizationSubscriberDetailConfig';
import { useOrganizationSubscriberDetail } from './hooks/useOrganizationSubscriberDetail';
import ActiveSubscriberDetailPage from './pages/ActiveSubscriberDetailPage';
import CompletedSubscriberDetailPage from './pages/CompletedSubscriberDetailPage';
import DefaultedSubscriberDetailPage from './pages/DefaultedSubscriberDetailPage';
import InputReleaseRequestSubscriberDetailPage from './pages/InputReleaseRequestSubscriberDetailPage';
import PendingApprovalSubscriberDetailPage from './pages/PendingApprovalSubscriberDetailPage';
import PendingCommitmentSubscriberDetailPage from './pages/PendingCommitmentSubscriberDetailPage';
import type { OrganizationStatusDetailPageProps } from './types/subscriberDetailTypes';

import type { SubscriberStatusTab } from '@/features/shared/InputFinancing/data/inputFinancingMockData';

type OrgSubscriberStatusTab = Extract<
  SubscriberStatusTab,
  | 'pending-approval'
  | 'pending-commitment'
  | 'input-release-request'
  | 'active'
  | 'completed'
  | 'defaulted'
>;

const STATUS_PAGE_MAP: Record<
  OrgSubscriberStatusTab,
  React.FC<OrganizationStatusDetailPageProps>
> = {
  'pending-approval': PendingApprovalSubscriberDetailPage,
  'pending-commitment': PendingCommitmentSubscriberDetailPage,
  'input-release-request': InputReleaseRequestSubscriberDetailPage,
  active: ActiveSubscriberDetailPage,
  completed: CompletedSubscriberDetailPage,
  defaulted: DefaultedSubscriberDetailPage,
};

/**
 * Resolves the organization status-specific detail page component.
 *
 * @param statusTab - Subscriber status tab from viewType query param.
 * @returns Matching page component, or active page as fallback.
 */
const resolveStatusPage = (
  statusTab: SubscriberStatusTab | null,
): React.FC<OrganizationStatusDetailPageProps> => {
  if (statusTab != null && statusTab in STATUS_PAGE_MAP) {
    return STATUS_PAGE_MAP[statusTab as OrgSubscriberStatusTab];
  }
  return ActiveSubscriberDetailPage;
};

/**
 * Routes organization subscriber detail to the correct status-specific page.
 */
const OrganizationSubscriberDetailRouter: React.FC = () => {
  const detailContext = useOrganizationSubscriberDetail();
  const {
    statusTab,
    statusLabel,
    subscriberName,
    listPath,
    isValidSubscriptionId,
    loading,
    error,
    detail,
  } = detailContext;

  const statusConfig = useMemo(
    () => getOrganizationSubscriberDetailConfig(statusTab),
    [statusTab],
  );

  const StatusPage = useMemo(() => resolveStatusPage(statusTab), [statusTab]);

  return (
    <OrganizationSubscriberDetailShell
      listPath={listPath}
      statusLabel={statusLabel}
      subscriberName={subscriberName}
      isValidSubscriptionId={isValidSubscriptionId}
      loading={loading}
      error={error}
    >
      {detail ? (
        <StatusPage
          detail={detail}
          detailContext={detailContext}
          statusConfig={statusConfig}
        />
      ) : null}
    </OrganizationSubscriberDetailShell>
  );
};

export default OrganizationSubscriberDetailRouter;
