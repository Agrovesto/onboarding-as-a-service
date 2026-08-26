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
  | 'packageName'
  | 'packageId'
  | 'crop'
  | 'season'
  | 'enrolledBy'
  | 'packageValue'
  | 'equityRequired'
  | 'repaymentDuration'
  | 'dateEnrolled'
  | 'approvedDate'
  | 'approvedOn'
  | 'commitment'
  | 'amountPaid'
  | 'balanceToPay'
  | 'deadline'
  | 'commitmentPaymentDeadline'
  | 'paymentDate'
  | 'totalPackageValue'
  | 'inputRelease'
  | 'collectionLocation'
  | 'inputValue'
  | 'equityPaid'
  | 'totalRepayable'
  | 'totalRepaid'
  | 'releaseDate'
  | 'repaymentStart'
  | 'dueDate'
  | 'outstanding'
  | 'nextPayment'
  | 'outstandingBalance'
  | 'totalValue'
  | 'amountRepaid'
  | 'completionDate'
  | 'rejectionReason'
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

/* -------------------------------------------------------------------------- */
/*                       FARMER POV COLUMN DEFINITIONS                        */
/* -------------------------------------------------------------------------- */

const FARMER_PENDING_APPROVAL_COLUMNS: SubscriberTableColumn[] = [
  { id: 'sn', label: 'S/n' },
  { id: 'packageName', label: 'Package Name' },
  { id: 'enrolledBy', label: 'Enrolled By' },
  { id: 'packageValue', label: 'Package Value' },
  { id: 'equityRequired', label: 'Equity Required' },
  { id: 'repaymentDuration', label: 'Repayment Duration' },
  { id: 'dateEnrolled', label: 'Date Enrolled' },
  { id: 'action', label: 'Action' },
];

const FARMER_PENDING_COMMITMENT_COLUMNS: SubscriberTableColumn[] = [
  { id: 'sn', label: 'S/n' },
  { id: 'packageName', label: 'Package Name' },
  { id: 'approvedDate', label: 'Approved Date' },
  { id: 'packageValue', label: 'Package Value' },
  { id: 'commitment', label: 'Commitment' },
  { id: 'amountPaid', label: 'Amount Paid' },
  { id: 'balanceToPay', label: 'Balance to Pay' },
  { id: 'deadline', label: 'Deadline' },
  { id: 'action', label: 'Action' },
];

const FARMER_COMMITMENT_PAID_COLUMNS: SubscriberTableColumn[] = [
  { id: 'sn', label: 'S/n' },
  { id: 'packageName', label: 'Package Name' },
  { id: 'commitmentPaid', label: 'Commitment Paid' },
  { id: 'paymentDate', label: 'Payment Date' },
  { id: 'totalPackageValue', label: 'Total Package Value' },
  { id: 'inputRelease', label: 'Input Release' },
  { id: 'collectionLocation', label: 'Collection Location' },
  { id: 'action', label: 'Action' },
];

const FARMER_INPUT_RELEASED_COLUMNS: SubscriberTableColumn[] = [
  { id: 'sn', label: 'S/n' },
  { id: 'packageName', label: 'Package Name' },
  { id: 'inputValue', label: 'Input Value' },
  { id: 'totalRepayable', label: 'Total Repayable' },
  { id: 'releaseDate', label: 'Release Date' },
  { id: 'repaymentStart', label: 'Repayment Start' },
  { id: 'dueDate', label: 'Due Date' },
  { id: 'outstanding', label: 'Outstanding' },
  { id: 'nextPayment', label: 'Next payment' },
  { id: 'action', label: 'Action' },
];

const FARMER_ACTIVE_COLUMNS: SubscriberTableColumn[] = [
  { id: 'sn', label: 'S/n' },
  { id: 'packageId', label: 'Package ID' },
  { id: 'crop', label: 'Crop' },
  { id: 'season', label: 'Season' },
  { id: 'releaseDate', label: 'Release Date' },
  { id: 'totalValue', label: 'Total Value' },
  { id: 'commitmentPaid', label: 'Commitment Paid' },
  { id: 'amountRepaid', label: 'Amount Repaid' },
  { id: 'outstanding', label: 'Outstanding' },
  { id: 'nextPayment', label: 'Next payment' },
  { id: 'action', label: 'Action' },
];

const FARMER_COMPLETED_COLUMNS: SubscriberTableColumn[] = [
  { id: 'sn', label: 'S/n' },
  { id: 'packageId', label: 'Package ID' },
  { id: 'crop', label: 'Crop' },
  { id: 'season', label: 'Season' },
  { id: 'totalValue', label: 'Total Value' },
  { id: 'totalRepaid', label: 'Total Repaid' },
  { id: 'completionDate', label: 'Completion Date' },
  { id: 'action', label: 'Action' },
];

const FARMER_REJECTED_COLUMNS: SubscriberTableColumn[] = [
  { id: 'sn', label: 'S/n' },
  { id: 'packageId', label: 'Package ID' },
  { id: 'crop', label: 'Crop' },
  { id: 'season', label: 'Season' },
  { id: 'packageValue', label: 'Package Value' },
  { id: 'equityRequired', label: 'Commitment Required' },
  { id: 'rejectionDate', label: 'Rejection Date' },
  { id: 'rejectionReason', label: 'Rejection Reason' },
  { id: 'action', label: 'Action' },
];

/* -------------------------------------------------------------------------- */
/*                   ORGANIZATION / OTHER POV COLUMNS                         */
/* -------------------------------------------------------------------------- */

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
  if (pov === 'farmer') {
    switch (activeStatusTab) {
      case 'pending-approval':
        return FARMER_PENDING_APPROVAL_COLUMNS;
      case 'pending-commitment':
        return FARMER_PENDING_COMMITMENT_COLUMNS;
      case 'commitment-paid':
        return FARMER_COMMITMENT_PAID_COLUMNS;
      case 'input-released':
        return FARMER_INPUT_RELEASED_COLUMNS;
      case 'active':
        return FARMER_ACTIVE_COLUMNS;
      case 'completed':
        return FARMER_COMPLETED_COLUMNS;
      case 'rejected':
        return FARMER_REJECTED_COLUMNS;
      default:
        return FARMER_PENDING_APPROVAL_COLUMNS;
    }
  }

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
 * @param pov - Organization, agent, or farmer point of view.
 * @param activeStatusTab - Active tab identifier.
 * @returns Ordered export column headers (excludes Action).
 */
export const getSubscriberExportHeaders = (
  pov: InputFinancingPov,
  activeStatusTab?: SubscriberStatusTab,
): string[] =>
  getSubscriberTableColumns(pov, activeStatusTab)
    .filter((column) => column.id !== 'action')
    .map((column) => column.label);