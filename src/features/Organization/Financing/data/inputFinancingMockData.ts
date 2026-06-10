/**
 * Shared tab identifiers and descriptions for the Input Financing module.
 */

/** Subscriber status sub-tab identifiers */
export type SubscriberStatusTab =
  | 'pending-approval'
  | 'pending-commitment'
  | 'active'
  | 'completed'
  | 'defaulted';

/** Top-level tab identifiers */
export type InputFinancingMainTab = 'package-configuration' | 'subscribers' | 'product-list';

/** Descriptions shown under each subscriber sub-tab */
export const SUBSCRIBER_STATUS_DESCRIPTIONS: Record<SubscriberStatusTab, string> = {
  'pending-approval':
    'These are applications enrolled by Agents but not yet approved by the Organization.',
  'pending-commitment':
    'These subscribers have been approved but are yet to complete their commitment payment.',
  active: 'These subscribers are actively enrolled and receiving input financing.',
  completed: 'These subscribers have fully completed their financing cycle.',
  defaulted: 'These subscribers have defaulted on their repayment obligations.',
};
