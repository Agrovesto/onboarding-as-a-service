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
 * - package → packageName
 * - commitment / commitmentPaid / equityPaid → commitmentValue / commitmentPaid
 * - inputValue / financingValue / totalFinancing → totalFinancingValue
 * - totalRepayable / totalRepaid → totalRepaymentValue
 * - outstandingBalance → repaymentBalance
 * - riskLevel → riskLevel
 * - recoveryMethod → repaymentMethod
 * - roi → roi
 * - submissionDate / dateSubmitted → subscribedOn
 * - rejectionDate → rejectedOn
 * - duration → not in list payload (shows —)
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
      return row.packageName || '—';
    case 'commitment':
      return formatInputFinancingCurrency(row.commitmentValue);
    case 'commitmentPaid':
    case 'equityPaid':
      return formatInputFinancingCurrency(row.commitmentPaid);
    case 'inputValue':
    case 'financingValue':
    case 'totalFinancing':
      return formatInputFinancingCurrency(row.totalFinancingValue);
    case 'totalRepayable':
    case 'totalRepaid':
      return formatInputFinancingCurrency(row.totalRepaymentValue);
    case 'outstandingBalance':
      return formatInputFinancingCurrency(row.repaymentBalance);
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
      return formatInputFinancingDate(row.rejectedOn);
    case 'status':
      return options.statusLabel ?? (row.subscriptionStatusName || '—');
    case 'duration':
      // Duration is not part of the list payload.
      return '—';
    case 'action':
      return '';
    default:
      return '—';
  }
};
