import type { SubscriberTableColumnId } from '../config/subscriberTableConfig';

import {
  formatInputFinancingCurrency,
  formatInputFinancingDate,
  formatInputFinancingShortDate,
  formatRecoveryRate,
  formatSubscriptionTypeLabel,
} from './inputFinancingHelpers';

import type { GetSubscribersForInputFinancingResponse } from '@/services/organization/input-financing/inputfinancing.service.types';

/** One row from the subscribers list API. */
export type InputFinancingSubscriberListRow =
  GetSubscribersForInputFinancingResponse['data'][number];

/**
 * Formats recovery as a percentage for the Active subscribers table.
 *
 * Prefers `recoveryRate` from the list API. When that is missing, derives the
 * rate from repaid ÷ financed (`totalRepaymentValue` / `totalFinancingValue`).
 *
 * @param row - List API subscriber row.
 * @returns Formatted percentage (e.g. `47%`) or a dash when it cannot be determined.
 */
const formatSubscriberRecoveryRate = (row: InputFinancingSubscriberListRow): string => {
  if (row.recoveryRate != null && Number.isFinite(row.recoveryRate)) {
    return formatRecoveryRate(row.recoveryRate);
  }
  if (row.totalFinancingValue > 0 && Number.isFinite(row.totalRepaymentValue)) {
    return formatRecoveryRate(
      Math.round((row.totalRepaymentValue / row.totalFinancingValue) * 100),
    );
  }
  return '—';
};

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
 * - commitmentBalance → commitmentBalance
 * - days → commitmentDaysLeft
 * - daysOverdue → daysOverdue
 * - inputValue / financingValue / totalFinancing → totalFinancingValue
 * - totalRepayable / totalRepaid → totalRepaymentValue
 * - outstandingBalance → repaymentBalance
 * - recovery → recoveryRate, else repaid ÷ financed
 * - nextDue → nextDueDate
 * - completedOn → completedOn
 * - approvedOn → approvedOn
 * - duration → repaymentDuration
 * - agent → agent (fallback: createdBy)
 * - riskLevel → riskLevel
 * - recoveryMethod → repaymentMethod
 * - roi → roi
 * - submissionDate / dateSubmitted → subscribedOn
 * - rejectionDate → rejectedOn
 * - status → subscriptionStatusName
 * - duration (agent completed) → not in list payload (shows —)
 *
 * @param columnId - Table column id.
 * @param row - List API subscriber row.
 * @param options - Serial number for the S/n column.
 * @returns Display string or React-ready primitive for the cell.
 */
export const getSubscriberListCellValue = (
  columnId: SubscriberTableColumnId,
  row: InputFinancingSubscriberListRow,
  options: {
    serialNumber?: number;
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
    case 'commitmentBalance':
      return formatInputFinancingCurrency(row.commitmentBalance);
    case 'days':
      return row.commitmentDaysLeft != null && Number.isFinite(row.commitmentDaysLeft)
        ? String(row.commitmentDaysLeft)
        : '—';
    case 'daysOverdue':
      return row.daysOverdue != null && Number.isFinite(row.daysOverdue)
        ? String(row.daysOverdue)
        : '—';
    case 'inputValue':
    case 'financingValue':
    case 'totalFinancing':
      return formatInputFinancingCurrency(row.totalFinancingValue);
    case 'totalRepayable':
    case 'totalRepaid':
      return formatInputFinancingCurrency(row.totalRepaymentValue);
    case 'outstandingBalance':
      return formatInputFinancingCurrency(row.repaymentBalance);
    case 'recovery':
      return formatSubscriberRecoveryRate(row);
    case 'nextDue':
      return formatInputFinancingDate(row.nextDueDate);
    case 'completedOn':
      return formatInputFinancingShortDate(row.completedOn);
    case 'approvedOn':
      return formatInputFinancingDate(row.approvedOn);
    case 'agent':
      return row.agent?.trim() || row.createdBy || '—';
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
      return row.subscriptionStatusName.trim() || '—';
    case 'duration':
      return row.repaymentDuration?.trim() || '—';
    case 'action':
      return '';
    default:
      return '—';
  }
};
