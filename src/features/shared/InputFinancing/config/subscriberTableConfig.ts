import type { SubscriberStatusTab } from '../data/inputFinancingMockData';

import type { InputFinancingPov } from './inputFinancingPov';

/** Column identifiers for the subscribers table. */
export type SubscriberTableColumnId =
  | 'sn'
  | 'subscriberName'
  | 'type'
  | 'createdBy'
  | 'location'
  | 'package'
  | 'commitment'
  | 'inputValue'
  | 'equityPaid'
  | 'totalRepayable'
  | 'totalRepaid'
  | 'outstandingBalance'
  | 'riskLevel'
  | 'recoveryMethod'
  | 'duration'
  | 'roi'
  | 'totalFinancing'
  | 'dateSubmitted'
  | 'status'
  | 'commitmentPaid'
  | 'financingValue'
  | 'submissionDate'
  | 'rejectionDate'
  | 'action';

export interface SubscriberTableColumn {
  /** Unique column key used for rendering. */
  id: SubscriberTableColumnId;
  /** Table header label. */
  label: string;
}

const ORGANIZATION_SUBSCRIBER_COLUMNS: SubscriberTableColumn[] = [
  { id: 'sn', label: 'S/n' },
  { id: 'subscriberName', label: 'Subscriber Name' },
  { id: 'type', label: 'Type' },
  { id: 'createdBy', label: 'Created By' },
  { id: 'location', label: 'Location' },
  { id: 'package', label: 'Package' },
  { id: 'commitment', label: 'Commitment' },
  { id: 'totalFinancing', label: 'EOP' },
  { id: 'dateSubmitted', label: 'Date submitted' },
  { id: 'status', label: 'Status' },
  { id: 'action', label: 'Action' },
];

const PENDING_APPROVAL_COLUMNS: SubscriberTableColumn[] = [
  { id: 'sn', label: 'S/n' },
  { id: 'subscriberName', label: 'Subscriber Name' },
  { id: 'type', label: 'Type' },
  { id: 'package', label: 'Package' },
  { id: 'commitment', label: 'Commitment (₦)' },
  { id: 'action', label: 'Action' },
];

const PENDING_COMMITMENT_COLUMNS: SubscriberTableColumn[] = [
  { id: 'sn', label: 'S/n' },
  { id: 'subscriberName', label: 'Subscriber Name' },
  { id: 'type', label: 'Type' },
  { id: 'package', label: 'Package' },
  { id: 'commitment', label: 'Commitment (₦)' },
  { id: 'commitmentPaid', label: 'Amount Paid (₦)' },
  { id: 'action', label: 'Action' },
];

const COMMITMENT_PAID_COLUMNS: SubscriberTableColumn[] = [
  { id: 'sn', label: 'S/n' },
  { id: 'subscriberName', label: 'Subscriber Name' },
  { id: 'type', label: 'Type' },
  { id: 'package', label: 'Package' },
  { id: 'commitment', label: 'Commitment (₦)' },
  { id: 'commitmentPaid', label: 'Amount Paid (₦)' },
  { id: 'action', label: 'Action' },
];

const INPUT_RELEASED_COLUMNS: SubscriberTableColumn[] = [
  { id: 'sn', label: 'S/n' },
  { id: 'subscriberName', label: 'Subscriber Name' },
  { id: 'type', label: 'Type' },
  { id: 'package', label: 'Package' },
  { id: 'inputValue', label: 'Input Value' },
  { id: 'equityPaid', label: 'Equity Paid' },
  { id: 'outstandingBalance', label: 'Outstanding Balance' },
  { id: 'riskLevel', label: 'Risk Level' },
  { id: 'action', label: 'Action' },
];

const ACTIVE_COLUMNS: SubscriberTableColumn[] = [
  { id: 'sn', label: 'S/n' },
  { id: 'subscriberName', label: 'Subscriber Name' },
  { id: 'type', label: 'Type' },
  { id: 'package', label: 'Package' },
  { id: 'inputValue', label: 'Input Value' },
  { id: 'totalRepayable', label: 'Total Repayable' },
  { id: 'outstandingBalance', label: 'Outstanding' },
  { id: 'riskLevel', label: 'Risk Level' },
  { id: 'action', label: 'Action' },
];

const COMPLETED_COLUMNS: SubscriberTableColumn[] = [
  { id: 'sn', label: 'S/n' },
  { id: 'subscriberName', label: 'Subscriber Name' },
  { id: 'type', label: 'Type' },
  { id: 'package', label: 'Package' },
  { id: 'inputValue', label: 'Input Value' },
  { id: 'totalRepaid', label: 'Total Repaid' },
  { id: 'recoveryMethod', label: 'Recovery Meth' },
  { id: 'duration', label: 'Duration' },
  { id: 'roi', label: 'ROI' },
  { id: 'action', label: 'Action' },
];

const REJECTED_COLUMNS: SubscriberTableColumn[] = [
  { id: 'sn', label: 'S/n' },
  { id: 'subscriberName', label: 'Subscriber Name' },
  { id: 'type', label: 'Type' },
  { id: 'package', label: 'Package' },
  { id: 'financingValue', label: 'Financing Value' },
  { id: 'submissionDate', label: 'Submission Date' },
  { id: 'rejectionDate', label: 'Rejection Date' },
  { id: 'action', label: 'Action' },
];

/**
 * Returns subscriber table column definitions for the given POV.
 *
 * @param pov - Organization or agent point of view.
 * @returns Ordered column configuration for the subscribers table.
 */
export const getSubscriberTableColumns = (
  pov: InputFinancingPov,
  activeStatusTab?: SubscriberStatusTab,
): SubscriberTableColumn[] => {
  if (activeStatusTab === 'pending-approval') {
    return PENDING_APPROVAL_COLUMNS;
  }
  if (activeStatusTab === 'pending-commitment') {
    return PENDING_COMMITMENT_COLUMNS;
  }
  if (activeStatusTab === 'commitment-paid') {
    return COMMITMENT_PAID_COLUMNS;
  }
  if (activeStatusTab === 'input-released') {
    return INPUT_RELEASED_COLUMNS;
  }
  if (activeStatusTab === 'active') {
    return ACTIVE_COLUMNS;
  }
  if (activeStatusTab === 'completed') {
    return COMPLETED_COLUMNS;
  }
  if (activeStatusTab === 'rejected') {
    return REJECTED_COLUMNS;
  }
  return pov === 'agent' ? PENDING_APPROVAL_COLUMNS : ORGANIZATION_SUBSCRIBER_COLUMNS;
};

/**
 * Returns PDF/export header labels for the subscribers table.
 *
 * @param pov - Organization or agent point of view.
 * @returns Ordered export column headers (excludes Action).
 */
export const getSubscriberExportHeaders = (
  pov: InputFinancingPov,
  activeStatusTab?: SubscriberStatusTab,
): string[] =>
  getSubscriberTableColumns(pov, activeStatusTab)
    .filter((column) => column.id !== 'action')
    .map((column) => column.label);
