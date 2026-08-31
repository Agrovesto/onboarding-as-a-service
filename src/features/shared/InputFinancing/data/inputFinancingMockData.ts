import type { InputFinancingPov } from '../config/inputFinancingPov';

/**
 * Shared tab identifiers and descriptions for the Input Financing module.
 */

/** Subscriber status sub-tab identifiers */
export type SubscriberStatusTab =
  | 'pending-approval'
  | 'pending-commitment'
  | 'input-release-request'
  | 'commitment-paid'
  | 'pending-disbursement'
  | 'input-released'
  | 'active'
  | 'completed'
  | 'defaulted'
  | 'rejected';

/** Tab item shape for subscriber status sub-tabs. */
export interface SubscriberStatusTabItem {
  id: SubscriberStatusTab;
  label: string;
}

/** Tab item shape for farmer POV subscriber status sub-tabs. */
export interface FarmerSubscriberStatusTabItem {
  id: FarmerSubscriberStatusTab;
  label: string;
}


/** Top-level tab identifiers */
export type InputFinancingMainTab = 'package-configuration' | 'subscribers' | 'product-list';

/** Descriptions shown under each subscriber sub-tab */
export const SUBSCRIBER_STATUS_DESCRIPTIONS: Record<SubscriberStatusTab, string> = {
  'pending-approval':
    'These are applications enrolled by Agents but not yet approved by the Organization.',
  'pending-commitment':
    'These are approved subscribers awaiting equity payment.',
  'input-release-request':
    'These are subscribers awaiting input release approval',
  'commitment-paid':
    'These subscribers have completed their commitment payment and are awaiting input release.',
  'pending-disbursement':
    'Subscribers waiting for input disbursement.',
  'input-released':
    'These subscribers have received their inputs and are now in repayment phase',
  active: 'Subscribers who have received inputs and are currently repaying.',
  completed: 'Fully repaid subscribers.',
  defaulted: 'Subscribers who missed repayment thresholds.',
  rejected: 'These subscribers were rejected during the approval process.',
};

/** Agent POV descriptions for subscriber status sub-tabs */
export const AGENT_SUBSCRIBER_STATUS_DESCRIPTIONS: Record<SubscriberStatusTab, string> = {
  'pending-approval':
    'Subscribers awaiting organization approval before they can start financing.',
  'pending-commitment':
    'Approved subscribers who still need to complete their commitment payment.',
  'input-release-request':
    'Subscribers with pending input release requests awaiting organization approval.',
  'commitment-paid':
    'Subscribers who have paid their commitment and are awaiting input release.',
  'pending-disbursement':
    'Subscribers waiting for input disbursement.',
  'input-released':
    'Subscribers who have received their inputs and are now in repayment phase',
  active: 'Subscribers actively repaying their financed inputs',
  completed: 'Subscribers who have fully completed repayments and closed their packages',
  rejected: 'Subscribers whose applications were rejected by the organization.',
  defaulted: 'Subscribers who have defaulted on their repayment obligations.',
};
/** Membership POV descriptions for subscriber status sub-tabs */
export const MEMBERSHIP_SUBSCRIBER_STATUS_DESCRIPTIONS: Record<SubscriberStatusTab, string> = {
  'pending-approval':
    'Subscribers awaiting organization approval before they can start financing.',
  'pending-commitment':
    'Approved subscribers who still need to complete their commitment payment.',
  'input-release-request':
    'Subscribers with pending input release requests awaiting organization approval.',
  'commitment-paid':
    'Subscribers who have paid their commitment and are awaiting input release.',
  'pending-disbursement':
    'Subscribers waiting for input disbursement.',
  'input-released':
    'Subscribers who have received their inputs and are now in repayment phase',
  active: 'Subscribers actively repaying their financed inputs',
  completed: 'Subscribers who have fully completed repayments and closed their packages',
  rejected: 'Subscribers whose applications were rejected by the organization.',
  defaulted: 'Subscribers who have defaulted on their repayment obligations.',
};

/**
 * Farmer POV status tabs (excludes agent-only pending-disbursement).
 */
export type FarmerSubscriberStatusTab = Exclude<SubscriberStatusTab, 'pending-disbursement'>;

/** Farmer POV descriptions for subscriber status sub-tabs */
export const FARMER_SUBSCRIBER_STATUS_DESCRIPTIONS: Record<FarmerSubscriberStatusTab, string> = {
  'pending-approval':
    'Packages enrolled by Agent and awaiting Organization decision',
  'pending-commitment':
    'Approved packages awaiting full commitment payment',
  'input-release-request':
    'Subscribers with pending input release requests awaiting organization approval.',
  'commitment-paid':
    'Packages where full commitment has been paid and verified. Awaiting input release',
  'input-released':
    'Packages where input has been successfully delivered and repayment cycle has officially begun.',
  active: 'Packages where input has been successfully delivered and repayment cycle has officially begun.',
  completed: 'Packages where input has been successfully delivered and repayment cycle has officially begun.',
  rejected: 'Packages where input has been successfully delivered and repayment cycle has officially begun.',
  defaulted: 'Packages where you have defaulted on their repayment obligations.',
};

/** Organization POV subscriber status sub-tabs (ordered). */
export const ORGANIZATION_SUBSCRIBER_STATUS_TABS: SubscriberStatusTabItem[] = [
  { id: 'pending-approval', label: 'Pending Approval' },
  { id: 'pending-commitment', label: 'Pending Commitment' },
  { id: 'input-release-request', label: 'Input Release Requests' },
  { id: 'active', label: 'Active' },
  { id: 'completed', label: 'Completed' },
  { id: 'defaulted', label: 'Defaulted' },
];

/**
 * Agent POV status tabs (excludes Active — temporarily disabled).
 */
export type AgentSubscriberStatusTab = Exclude<SubscriberStatusTab, 'active'>;

/** Agent POV subscriber status sub-tabs (ordered). */
export const AGENT_SUBSCRIBER_STATUS_TABS: {
  id: AgentSubscriberStatusTab;
  label: string;
}[] = [
  { id: 'pending-approval', label: 'Pending Approval' },
  { id: 'pending-commitment', label: 'Pending Commitment' },
  { id: 'commitment-paid', label: 'Commitment Paid' },
  { id: 'pending-disbursement', label: 'Pending Disbursement' },
  { id: 'input-released', label: 'Input Released' },
  // { id: 'active', label: 'Active' },
  { id: 'completed', label: 'Completed' },
  { id: 'rejected', label: 'Rejected' },
];

/** Membership POV subscriber status sub-tabs (ordered). */
export const MEMBERSHIP_SUBSCRIBER_STATUS_TABS: SubscriberStatusTabItem[] = [
  { id: 'pending-approval', label: 'Pending Approval' },
  { id: 'pending-commitment', label: 'Pending Commitment' },
  { id: 'commitment-paid', label: 'Commitment Paid' },
  { id: 'input-released', label: 'Input Released' },
  { id: 'active', label: 'Active' },
  { id: 'completed', label: 'Completed' },
  { id: 'rejected', label: 'Rejected' },
];
/** Membership POV subscriber status sub-tabs (ordered). */
export const FARMER_SUBSCRIBER_STATUS_TABS: {
  id: FarmerSubscriberStatusTab;
  label: string;
}[] = [
  { id: 'pending-approval', label: 'Pending Approval' },
  { id: 'pending-commitment', label: 'Pending Commitment' },
  { id: 'commitment-paid', label: 'Commitment Paid' },
  { id: 'input-released', label: 'Input Released' },
  { id: 'active', label: 'Active' },
  { id: 'completed', label: 'Completed' },
  { id: 'rejected', label: 'Rejected' },
];

/**
 * Returns subscriber sub-tab descriptions for the given POV.
 *
 * @param pov - Organization or agent point of view.
 * @returns Status tab description map.
 */
export const getSubscriberStatusDescriptions = (
  pov: InputFinancingPov,
): Record<SubscriberStatusTab, string> =>
  pov === 'agent' ? AGENT_SUBSCRIBER_STATUS_DESCRIPTIONS : SUBSCRIBER_STATUS_DESCRIPTIONS;

/**
 * Returns subscriber status sub-tab definitions for the given POV.
 *
 * @param pov - Organization or agent point of view.
 * @returns Ordered status tab items with labels.
 */
export const getSubscriberStatusTabs = (pov: InputFinancingPov): SubscriberStatusTabItem[] =>
  pov === 'agent'
    ? (AGENT_SUBSCRIBER_STATUS_TABS as SubscriberStatusTabItem[])
    : ORGANIZATION_SUBSCRIBER_STATUS_TABS;
