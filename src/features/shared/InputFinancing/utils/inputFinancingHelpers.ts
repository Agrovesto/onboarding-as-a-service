import moment from 'moment';

import type { SubscriberStatusTab } from '../data/inputFinancingMockData';

import type { StatusBadgeTone } from '@/components/common/StatusBadge';
import { AppTableExportOption } from '@/components/ui/AppTable';
import { ApprovalState, ExportFormat, SubscriberType } from '@/utils/functions/Enums';

/** Maps UI subscriber sub-tab ids to API viewType enum values */
export const SUBSCRIBER_STATUS_TO_VIEW_TYPE: Record<SubscriberStatusTab, SubscriberType> = {
  'pending-approval': SubscriberType.PENDING_APPROVAL,
  'pending-commitment': SubscriberType.PENDING_COMMITMENT,
  'input-release-request': SubscriberType.INPUT_RELEASE_REQUEST,
  'commitment-paid': SubscriberType.COMMITMENT_PAID,
  'pending-disbursement': SubscriberType.PENDING_DISBURSEMENT,
  'input-released': SubscriberType.INPUT_RELEASED,
  active: SubscriberType.ACTIVE,
  completed: SubscriberType.COMPLETED,
  defaulted: SubscriberType.DEFAULTED,
  rejected: SubscriberType.REJECTED,
};

/** Human-readable status labels derived from the active sub-tab */
export const SUBSCRIBER_STATUS_LABELS: Record<SubscriberStatusTab, string> = {
  'pending-approval': 'Pending Approval',
  'pending-commitment': 'Pending Commitment',
  'input-release-request': 'Input Release Requests',
  'commitment-paid': 'Commitment Paid',
  'pending-disbursement': 'Pending Disbursement',
  'input-released': 'Input Released',
  active: 'Active',
  completed: 'Completed',
  defaulted: 'Defaulted',
  rejected: 'Rejected',
};

const nairaFormatter: Intl.NumberFormat = new Intl.NumberFormat('en-NG', {
  style: 'currency',
  currency: 'NGN',
  maximumFractionDigits: 0,
});

const numberFormatter: Intl.NumberFormat = new Intl.NumberFormat('en-NG');

/**
 * Formats a numeric amount as Nigerian Naira.
 *
 * @param value - Amount to format
 * @returns Formatted currency string
 */
export const formatInputFinancingCurrency = (value: number): string =>
  nairaFormatter.format(value);

/**
 * Formats a numeric count for dashboard cards.
 *
 * @param value - Count to format
 * @returns Formatted number string
 */
export const formatInputFinancingNumber = (value: number): string =>
  numberFormatter.format(value);

/**
 * Formats a recovery rate percentage for dashboard cards.
 *
 * @param value - Recovery rate (0–100)
 * @returns Formatted percentage string
 */
export const formatRecoveryRate = (value: number): string => `${value}%`;

/**
 * Formats an ISO date string for compact table display (e.g. "20 Jan 2026").
 *
 * @param dateString - Raw date from API
 * @returns Formatted date or fallback dash
 */
export const formatInputFinancingShortDate = (dateString: string | undefined): string => {
  if (!dateString) return '—';
  const parsed = moment(dateString);
  return parsed.isValid() ? parsed.format('D MMM YYYY') : dateString;
};

/**
 * Returns Tailwind text classes for a subscriber risk level.
 *
 * Low is green, Medium is amber, High is red. Unknown values stay default body color.
 *
 * @param riskLevel - Raw risk label from the list API.
 * @returns Tailwind class string for colored risk text.
 */
export const getRiskLevelTextClass = (riskLevel: string): string => {
  const normalized = riskLevel.trim().toLowerCase();
  if (normalized === 'low') {
    return 'font-medium text-[#16A34A]';
  }
  if (normalized === 'medium') {
    return 'font-medium text-[#F59E0B]';
  }
  if (normalized === 'high') {
    return 'font-medium text-[#DC2626]';
  }
  return 'text-[#1e1e1e]';
};

/**
 * Formats an ISO date string for table display.
 *
 * @param dateString - Raw date from API
 * @returns Formatted date or fallback dash
 */
export const formatInputFinancingDate = (dateString: string | undefined): string => {
  if (!dateString) return '—';
  const parsed = moment(dateString);
  return parsed.isValid() ? parsed.format('D MMM, YYYY') : dateString;
};

/**
 * Formats an ISO date string with an ordinal day (e.g. "1st Feb, 2026").
 *
 * @param dateString - Raw date from API
 * @returns Formatted date or fallback dash
 */
export const formatInputFinancingOrdinalDate = (dateString: string | undefined): string => {
  if (!dateString) return '—';
  const parsed = moment(dateString);
  return parsed.isValid() ? parsed.format('Do MMM, YYYY') : dateString;
};

/**
 * Formats a start/end ISO date pair for display.
 *
 * @param startDate - Range start from API
 * @param endDate - Range end from API
 * @returns Formatted range, single date, or dash when both empty
 */
export const formatInputFinancingDateRange = (
  startDate: string | undefined,
  endDate: string | undefined,
): string => {
  const start = startDate?.trim() ? formatInputFinancingDate(startDate) : '';
  const end = endDate?.trim() ? formatInputFinancingDate(endDate) : '';
  if (start && end && start !== '—' && end !== '—') {
    return `${start} - ${end}`;
  }
  if (start && start !== '—') {
    return start;
  }
  if (end && end !== '—') {
    return end;
  }
  return '—';
};

/**
 * Converts a date-only input (`YYYY-MM-DD`) to an ISO-8601 datetime string for the API.
 *
 * @param dateOnly - Date from `<input type="date" />`
 * @returns ISO datetime string, or empty string when invalid
 * @sideEffects None
 */
export const mapDateOnlyToIsoDateTime = (dateOnly: string): string => {
  const trimmed = dateOnly.trim();
  if (!trimmed) {
    return '';
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return `${trimmed}T00:00:00.000Z`;
  }
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    return '';
  }
  return parsed.toISOString();
};

/**
 * Converts an API ISO datetime to a date-only value for `<input type="date" />`.
 *
 * @param isoDateTime - ISO datetime from the API
 * @returns `YYYY-MM-DD` or empty string when invalid
 * @sideEffects None
 */
export const mapIsoDateTimeToDateOnly = (isoDateTime: string | undefined): string => {
  const trimmed = isoDateTime?.trim() ?? '';
  if (!trimmed) {
    return '';
  }
  const slice = trimmed.slice(0, 10);
  if (/^\d{4}-\d{2}-\d{2}$/.test(slice)) {
    return slice;
  }
  const parsed = moment(trimmed);
  return parsed.isValid() ? parsed.format('YYYY-MM-DD') : '';
};

/**
 * Maps numeric subscription type to a display label.
 *
 * @param subscriptionType - Numeric type from API (1 = Individual)
 * @returns Display label
 */
export const formatSubscriptionTypeLabel = (subscriptionType: number): string =>
  subscriptionType === 1 ? 'Individual' : 'Membership';

/**
 * Derives status badge tone from the active subscriber sub-tab.
 *
 * @param statusTab - Active sub-tab id
 * @returns Badge tone
 */
export const getSubscriberStatusTone = (statusTab: SubscriberStatusTab): StatusBadgeTone =>
  statusTab === 'active' || statusTab === 'completed' ? 'active' : 'inactive';

/**
 * Maps `subscriptionStatusName` from the subscribers list API to a badge tone.
 *
 * @param statusName - Raw status label from the API.
 * @returns Badge tone: blue for Paid, amber for Partial, green for Active/Completed, otherwise grey.
 */
export const getSubscriptionStatusNameTone = (statusName: string): StatusBadgeTone => {
  const normalized = statusName.trim().toLowerCase();
  if (normalized === 'paid') {
    return 'paid';
  }
  if (normalized === 'partial' || normalized === 'partially paid') {
    return 'partial';
  }
  if (normalized === 'active' || normalized === 'completed') {
    return 'active';
  }
  return 'inactive';
};

/** Export format options for the subscribers export dropdown */
export const EXPORT_FORMAT_OPTIONS: { label: string; format: ExportFormat }[] = [
  { label: 'Excel', format: ExportFormat.EXCEL },
  { label: 'PDF', format: ExportFormat.PDF },
];

export const EXPORT_FORMAT_OPTIONS_V2: AppTableExportOption[] = [
  { label: 'CSV', value: 'csv', formatCode: ExportFormat.EXCEL },
  { label: 'PDF', value: 'pdf', formatCode: ExportFormat.PDF },
];

/**
 * Formats commitment equity as Naira with optional percentage from the API.
 *
 * Uses `commitmentPercentage` as returned by the backend (already in percent, e.g. 5 = 5%).
 * Does not derive a percentage from amount ÷ total — backend is the source of truth.
 *
 * @param commitmentValue - Equity commitment amount in Naira from API
 * @param commitmentPercentage - Optional API percentage (e.g. 5.00 = 5%)
 * @returns Formatted string e.g. "₦30 (5%)" or "₦30" when percentage is absent
 */
export const formatEquityPercent = (
  commitmentValue: number,
  commitmentPercentage?: number,
): string => {
  const currency = formatInputFinancingCurrency(commitmentValue);
  if (commitmentPercentage != null && Number.isFinite(commitmentPercentage)) {
    const percent = Math.round(commitmentPercentage);
    return `${currency} (${percent}%)`;
  }
  return currency;
};

/**
 * Normalizes repayment schedule installment status for comparisons and display.
 *
 * Backend may return a string label (e.g. "Paid") or a numeric status code.
 *
 * @param status - Raw status from the repayment schedule API
 * @returns Trimmed lowercase string, or empty string when status is absent
 */
export const normalizeRepaymentScheduleStatus = (
  status: string | number | null | undefined,
): string => {
  if (status == null) {
    return '';
  }
  return String(status).trim().toLowerCase();
};

/**
 * Derives a human-readable installment status from schedule amounts.
 * Prefer amounts over numeric status codes, which are not documented as labels.
 *
 * @param item - Schedule row with payment amount fields
 * @returns Paid, Partial, or Pending
 */
export const resolveRepaymentScheduleStatusLabel = (item: {
  outstandingAmount: number;
  amountPaid: number;
}): string => {
  if (item.outstandingAmount <= 0) {
    return 'Paid';
  }
  if (item.amountPaid > 0) {
    return 'Partial';
  }
  return 'Pending';
};

/**
 * Backend `PaidFromAccount` values for commitment payment (`paidFromAccount` payload field).
 * Subscriber = 1, CurrentUser = 2.
 */
export const COMMITMENT_PAID_FROM_ACCOUNT = {
  SUBSCRIBER: 1,
  CURRENT_USER: 2,
} as const;

export type CommitmentPaidFromAccount =
  (typeof COMMITMENT_PAID_FROM_ACCOUNT)[keyof typeof COMMITMENT_PAID_FROM_ACCOUNT];

/** Pay-from options shown in the commitment payment drawer. */
export const COMMITMENT_PAY_FROM_OPTIONS: {
  value: CommitmentPaidFromAccount;
  label: string;
  description: string;
}[] = [
  {
    value: COMMITMENT_PAID_FROM_ACCOUNT.SUBSCRIBER,
    label: 'Subscriber',
    description: "Deduct the payment from the subscriber's wallet.",
  },
  {
    value: COMMITMENT_PAID_FROM_ACCOUNT.CURRENT_USER,
    label: 'Current User',
    description: "Deduct the payment from the current user's wallet.",
  },
];

/**
 * Parses a user-entered currency amount string into a number.
 *
 * @param value - Raw input value
 * @returns Parsed amount or NaN when invalid
 */
export const parseCommitmentAmountInput = (value: string): number => {
  const normalized = value.replace(/,/g, '').trim();
  if (normalized === '') return Number.NaN;
  return Number(normalized);
};

/** Maps UI labels to backend {@link ApprovalState} for subscription review. */
export const SUBSCRIPTION_APPROVAL_STATE = {
  APPROVED: ApprovalState.Approved,
  REJECTED: ApprovalState.Rejected,
} as const;

/** Geo coordinates captured at input release time. */
export interface ReleaseGeoLocation {
  latitude: number;
  longitude: number;
}

/**
 * Formats the release timestamp for display in the release modal.
 *
 * @param date - Date to format; defaults to now.
 * @returns Human-readable timestamp string.
 */
export const formatReleaseTimestamp = (date: Date = new Date()): string =>
  moment(date).format('D MMM, YYYY h:mm A');

/**
 * Resolves the agent's current geo-location for input release.
 *
 * @returns Latitude and longitude from the browser geolocation API.
 * @throws When geolocation is unavailable or permission is denied.
 */
export const getCurrentGeoLocation = (): Promise<ReleaseGeoLocation> =>
  new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Geolocation is not supported on this device.'));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
      },
      (error) => {
        if (error.code === error.PERMISSION_DENIED) {
          reject(new Error('Location permission denied. Enable location access to release inputs.'));
          return;
        }
        reject(new Error('Unable to determine your location. Please try again.'));
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0,
      },
    );
  });
