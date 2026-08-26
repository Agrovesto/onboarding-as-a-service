import type { SubscriberStatusTab } from '@/features/shared/InputFinancing/data/inputFinancingMockData';

/** Tab identifiers for organization subscriber detail views. */
export type SubscriberDetailTabId = 'financing-snapshot' | 'repayment-history' | 'documents';

/** Meta field keys shown in the subscriber header card. */
export type SubscriberDetailMetaField = 'type' | 'agent' | 'location' | 'enrollmentDate' | 'package';

/** Action bar variant per subscriber status. */
export type SubscriberDetailActionVariant =
  | 'pending-approval'
  | 'pending-commitment'
  | 'input-release-request'
  | 'release'
  | 'none'
  | 'reminder-escalate';

export type OrganizationSubscriberDetailStatusConfig = {
  metaFields: SubscriberDetailMetaField[];
  detailTabs: SubscriberDetailTabId[];
  actions: SubscriberDetailActionVariant;
};

export const SUBSCRIBER_DETAIL_TAB_LABELS: Record<SubscriberDetailTabId, string> = {
  'financing-snapshot': 'Financing Snapshot',
  'repayment-history': 'Repayment History',
  documents: 'Documents',
};

/** Organization POV subscriber detail configuration keyed by status tab. */
export const ORG_SUBSCRIBER_DETAIL_CONFIG: Record<
  Extract<
    SubscriberStatusTab,
    | 'pending-approval'
    | 'pending-commitment'
    | 'input-release-request'
    | 'active'
    | 'completed'
    | 'defaulted'
  >,
  OrganizationSubscriberDetailStatusConfig
> = {
  'pending-approval': {
    metaFields: ['type', 'agent', 'location', 'enrollmentDate'],
    detailTabs: [],
    actions: 'pending-approval',
  },
  'pending-commitment': {
    metaFields: ['type', 'agent', 'location', 'package'],
    detailTabs: ['financing-snapshot', 'documents'],
    actions: 'pending-commitment',
  },
  'input-release-request': {
    metaFields: ['type', 'agent', 'location', 'package'],
    detailTabs: ['financing-snapshot', 'repayment-history'],
    actions: 'input-release-request',
  },
  active: {
    metaFields: ['type', 'agent', 'location', 'package'],
    detailTabs: ['financing-snapshot', 'repayment-history'],
    actions: 'reminder-escalate',
  },
  completed: {
    metaFields: ['type', 'agent', 'location', 'package'],
    detailTabs: ['financing-snapshot', 'repayment-history'],
    actions: 'reminder-escalate',
  },
  defaulted: {
    metaFields: ['type', 'agent', 'location', 'package'],
    detailTabs: ['financing-snapshot', 'repayment-history'],
    actions: 'reminder-escalate',
  },
};

/**
 * Resolves organization subscriber detail config for a status tab.
 * Falls back to active config when status is unknown.
 *
 * @param statusTab - Resolved subscriber status tab from viewType.
 * @returns Configuration for meta fields, tabs, and actions.
 */
export const getOrganizationSubscriberDetailConfig = (
  statusTab: SubscriberStatusTab | null,
): OrganizationSubscriberDetailStatusConfig => {
  if (statusTab != null && statusTab in ORG_SUBSCRIBER_DETAIL_CONFIG) {
    return ORG_SUBSCRIBER_DETAIL_CONFIG[
      statusTab as keyof typeof ORG_SUBSCRIBER_DETAIL_CONFIG
    ];
  }
  return ORG_SUBSCRIBER_DETAIL_CONFIG.active;
};

/**
 * Builds tab bar items from configured tab ids.
 *
 * @param tabIds - Tab identifiers from status config.
 * @returns Tab bar items with labels.
 */
export const buildSubscriberDetailTabItems = (
  tabIds: SubscriberDetailTabId[],
): { id: SubscriberDetailTabId; label: string }[] =>
  tabIds.map((id) => ({
    id,
    label: SUBSCRIBER_DETAIL_TAB_LABELS[id],
  }));
