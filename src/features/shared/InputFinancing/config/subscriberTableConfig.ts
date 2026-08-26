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
  | 'commitmentBalance'
  | 'days'
  | 'daysOverdue'
  | 'recovery'
  | 'nextDue'
  | 'completedOn'
  | 'approvedOn'
  | 'agent'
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
  { id: 'approvedOn', label: 'Approved on' },
  { id: 'action', label: 'Action' },
];

const ORGANIZATION_PENDING_COMMITMENT_COLUMNS: SubscriberTableColumn[] = [
  { id: 'sn', label: 'S/n' },
  { id: 'subscriberName', label: 'Subscriber Name' },
  { id: 'type', label: 'Type' },
  { id: 'package', label: 'Package' },
  { id: 'commitment', label: 'Required' },
  { id: 'commitmentPaid', label: 'Paid' },
  { id: 'commitmentBalance', label: 'Balance' },
  { id: 'status', label: 'Status' },
  { id: 'days', label: 'Days' },
  { id: 'approvedOn', label: 'Approved on' },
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

const PENDING_DISBURSEMENT_COLUMNS: SubscriberTableColumn[] = [...ACTIVE_COLUMNS];

const ORGANIZATION_ACTIVE_COLUMNS: SubscriberTableColumn[] = [
  { id: 'sn', label: 'S/n' },
  { id: 'subscriberName', label: 'Subscriber Name' },
  { id: 'package', label: 'Package' },
  { id: 'totalFinancing', label: 'Financed' },
  { id: 'totalRepaid', label: 'Repaid' },
  { id: 'outstandingBalance', label: 'Outstanding' },
  { id: 'recovery', label: 'Recovery' },
  { id: 'nextDue', label: 'Next Due' },
  { id: 'riskLevel', label: 'Risk' },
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

const ORGANIZATION_COMPLETED_COLUMNS: SubscriberTableColumn[] = [
  { id: 'sn', label: 'S/n' },
  { id: 'subscriberName', label: 'Subscriber Name' },
  { id: 'package', label: 'Package' },
  { id: 'totalFinancing', label: 'Financed' },
  { id: 'totalRepaid', label: 'Repaid' },
  { id: 'completedOn', label: 'Completed On' },
  { id: 'duration', label: 'Duration' },
  { id: 'agent', label: 'Agent' },
  { id: 'action', label: 'Action' },
];

const ORGANIZATION_DEFAULTED_COLUMNS: SubscriberTableColumn[] = [
  { id: 'sn', label: 'S/n' },
  { id: 'subscriberName', label: 'Subscriber Name' },
  { id: 'package', label: 'Package' },
  { id: 'totalFinancing', label: 'Financed' },
  { id: 'outstandingBalance', label: 'Outstanding' },
  { id: 'daysOverdue', label: 'Days Overdue' },
  { id: 'recovery', label: 'Recovery' },
  { id: 'riskLevel', label: 'Risk' },
  { id: 'agent', label: 'Agent' },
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
 * Returns subscriber table column definitions for the given POV and status tab.
 *
 * Organization pending-approval uses Created By, Location, Commitment, EOP,
 * Date submitted, and Status. Organization pending-commitment uses Required, Paid,
 * Balance, payment Status, Days, and Approved on. Organization active uses Financed, Repaid,
 * Outstanding, Recovery, Next Due, and Risk. Organization completed uses Financed,
 * Repaid, Completed On, Duration, and Agent. Organization defaulted uses Financed,
 * Outstanding, Days Overdue, Recovery, Risk, and Agent. Agent tabs keep the shorter enrollment sets.
 *
 * @param pov - Organization or agent point of view.
 * @param activeStatusTab - Optional status sub-tab used to select the column set.
 * @returns Ordered column configuration for the subscribers table.
 */
export const getSubscriberTableColumns = (
  pov: InputFinancingPov,
  activeStatusTab?: SubscriberStatusTab,
): SubscriberTableColumn[] => {
  if (activeStatusTab === 'pending-approval') {
    return pov === 'organization' ? ORGANIZATION_SUBSCRIBER_COLUMNS : PENDING_APPROVAL_COLUMNS;
  }
  if (activeStatusTab === 'pending-commitment') {
    return pov === 'organization'
      ? ORGANIZATION_PENDING_COMMITMENT_COLUMNS
      : PENDING_COMMITMENT_COLUMNS;
  }
  if (activeStatusTab === 'input-release-request') {
    return ORGANIZATION_SUBSCRIBER_COLUMNS;
  }
  if (activeStatusTab === 'commitment-paid') {
    return COMMITMENT_PAID_COLUMNS;
  }
  if (activeStatusTab === 'pending-disbursement') {
    return PENDING_DISBURSEMENT_COLUMNS;
  }
  if (activeStatusTab === 'input-released') {
    return INPUT_RELEASED_COLUMNS;
  }
  if (activeStatusTab === 'active') {
    return pov === 'organization' ? ORGANIZATION_ACTIVE_COLUMNS : ACTIVE_COLUMNS;
  }
  if (activeStatusTab === 'completed') {
    return pov === 'organization' ? ORGANIZATION_COMPLETED_COLUMNS : COMPLETED_COLUMNS;
  }
  if (activeStatusTab === 'defaulted') {
    return ORGANIZATION_DEFAULTED_COLUMNS;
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
