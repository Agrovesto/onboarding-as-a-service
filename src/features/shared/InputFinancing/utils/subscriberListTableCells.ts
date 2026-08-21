import type { SubscriberTableColumnId } from '../config/subscriberTableConfig';

import {
  formatInputFinancingCurrency,
  formatInputFinancingDate,
  formatSubscriptionTypeLabel,
} from './inputFinancingHelpers';

import type { GetSubscribersForInputFinancingResponse } from '@/services/organization/input-financing/inputfinancing.service.types';

/** One row from the subscribers list API. */
export type InputFinancingSubscriberListRow =
  GetSubscribersForInputFinancingResponse['data'][number];

/**
 * subscribers-table cell value from the list API row only.
 *
 * Field map (UI column → list payload):
 * - subscriberName → subscriberName
 * - type → subscriptionTypeName (fallback: subscriptionType)
 * - createdBy → createdBy
 * - location → location
 * - package / packageName → packageName
 * - packageId → packageId
 * - crop → crop
 * - season → season
 * - enrolledBy → enrolledBy
 * - packageValue / totalPackageValue / totalValue → packageValue
 * - equityRequired → equityRequired
 * - repaymentDuration → repaymentDuration
 * - dateEnrolled → dateEnrolled
 * - approvedDate → approvedDate
 * - commitment → commitmentValue
 * - amountPaid / commitmentPaid / equityPaid → commitmentPaid
 * - balanceToPay → balanceToPay
 * - deadline → deadline
 * - paymentDate → paymentDate
 * - inputRelease → inputRelease
 * - collectionLocation → collectionLocation
 * - inputValue / financingValue / totalFinancing → totalFinancingValue
 * - totalRepayable / totalRepaid / amountRepaid → totalRepaymentValue
 * - releaseDate → releaseDate
 * - repaymentStart → repaymentStart
 * - dueDate → dueDate
 * - outstanding / outstandingBalance → repaymentBalance
 * - nextPayment → nextPayment
 * - completionDate → completionDate
 * - rejectionDate → rejectedOn
 * - rejectionReason → rejectionReason
 * - riskLevel → riskLevel
 * - recoveryMethod → repaymentMethod
 * - roi → roi
 * - submissionDate / dateSubmitted → subscribedOn
 * - duration → duration
 *
 * @param columnId - Table column id.
 * @param row - List API subscriber row.
 * @param options - Serial number and status label for derived columns.
 * @returns Display string or React-ready primitive for the cell.
 */
export const getSubscriberListCellValue = (
  columnId: SubscriberTableColumnId,
  row: InputFinancingSubscriberListRow,
  options: {
    serialNumber?: number;
    statusLabel?: string;
  } = {},
): string => {
  switch (columnId) {
    case 'sn':
      return String(options.serialNumber ?? '—');
    case 'subscriberName':
      return row.subscriberName || '—';
    case 'type':
      return (
        row.subscriptionTypeName?.trim() ||
        formatSubscriptionTypeLabel(row.subscriptionType)
      );
    case 'createdBy':
      return row.createdBy || '—';
    case 'location':
      return row.location || '—';
    case 'package':
    case 'packageName':
      return row.packageName || '—';
    case 'packageId':
      return row.packageId ? String(row.packageId) : '—';
    case 'crop':
      return row.crop ?? '—';
    case 'season':
      return row.season ?? '—';
    case 'enrolledBy':
      return row.enrolledBy || row.createdBy || '—';
    case 'packageValue':
    case 'totalPackageValue':
    case 'totalValue':
      return formatInputFinancingCurrency(row.packageValue ?? row.totalFinancingValue);
    case 'equityRequired':
      return formatInputFinancingCurrency(row.equityRequired ?? row.commitmentValue);
    case 'repaymentDuration':
      return row.repaymentDuration ?? '—';
    case 'dateEnrolled':
      return formatInputFinancingDate(row.dateEnrolled ?? row.subscribedOn);
    case 'approvedDate':
      return formatInputFinancingDate(row.approvedDate);
    case 'commitment':
      return formatInputFinancingCurrency(row.commitmentValue);
    case 'amountPaid':
    case 'commitmentPaid':
    case 'equityPaid':
      return formatInputFinancingCurrency(row.amountPaid ?? row.commitmentPaid);
    case 'balanceToPay':
      return formatInputFinancingCurrency(row.balanceToPay ?? row.repaymentBalance);
    case 'deadline':
      return formatInputFinancingDate(row.deadline);
    case 'paymentDate':
      return formatInputFinancingDate(row.paymentDate);
    case 'inputRelease':
      return row.inputRelease ?? '—';
    case 'collectionLocation':
      return row.collectionLocation ?? '—';
    case 'inputValue':
    case 'financingValue':
    case 'totalFinancing':
      return formatInputFinancingCurrency(row.inputValue ?? row.totalFinancingValue);
    case 'totalRepayable':
    case 'totalRepaid':
    case 'amountRepaid':
      return formatInputFinancingCurrency(row.amountRepaid ?? row.totalRepaymentValue);
    case 'releaseDate':
      return formatInputFinancingDate(row.releaseDate);
    case 'repaymentStart':
      return formatInputFinancingDate(row.repaymentStart);
    case 'dueDate':
      return formatInputFinancingDate(row.dueDate);
    case 'outstanding':
    case 'outstandingBalance':
      return formatInputFinancingCurrency(row.outstanding ?? row.repaymentBalance);
    case 'nextPayment':
      return row.nextPayment ? formatInputFinancingCurrency(row.nextPayment) : '—';
    case 'completionDate':
      return formatInputFinancingDate(row.completionDate);
    case 'riskLevel':
      return row.riskLevel || '—';
    case 'recoveryMethod':
      return row.repaymentMethod || '—';
    case 'roi':
      return formatInputFinancingCurrency(row.roi);
    case 'submissionDate':
    case 'dateSubmitted':
      return formatInputFinancingDate(row.subscribedOn);
    case 'rejectionDate':
      return formatInputFinancingDate(row.rejectionDate ?? row.rejectedOn);
    case 'rejectionReason':
      return row.rejectionReason ?? '—';
    case 'status':
      return options.statusLabel ?? (row.subscriptionStatusName || '—');
    case 'duration':
      return row.repaymentDuration ?? '—';
    case 'action':
      return '';
    default:
      return '—';
  }
};