import type { OrganizationSubscriberDetailStatusConfig } from '../config/organizationSubscriberDetailConfig';

import type { SubscriberStatusTab } from '@/features/shared/InputFinancing/data/inputFinancingMockData';
import type { GetSubscriptionDetailForInputFinancingResponse } from '@/services/organization/input-financing/inputfinancing.service.types';
import type { SubscriberType } from '@/utils/functions/Enums';

/** Router location state passed from the subscribers list. */
export type SubscriberDetailLocationState = {
  subscriberName?: string;
  packageName?: string;
  subscriberUserId?: string;
  subscribedOn?: string;
  rejectedOn?: string;
};

export type SubscriptionDetailData = GetSubscriptionDetailForInputFinancingResponse['data'];

/** Shared props passed to organization status-specific detail pages. */
export type OrganizationStatusDetailPageProps = {
  detail: SubscriptionDetailData;
  detailContext: OrganizationSubscriberDetailContext;
  statusConfig: OrganizationSubscriberDetailStatusConfig;
};

/** Shared context returned by useOrganizationSubscriberDetail. */
export type OrganizationSubscriberDetailContext = {
  businessCode: string;
  organizationCode: string;
  subscriptionId: number;
  viewType: SubscriberType;
  statusTab: SubscriberStatusTab | null;
  statusLabel: string;
  detail: SubscriptionDetailData | null;
  loading: boolean;
  error: string | null;
  subscriberName: string;
  subscriberUserId: string;
  packageName: string;
  listPath: string;
  isValidSubscriptionId: boolean;
  loadDetail: () => Promise<void>;
};
