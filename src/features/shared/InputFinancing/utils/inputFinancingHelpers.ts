import moment from 'moment';

import type { SubscriberStatusTab } from '../data/inputFinancingMockData';

import type { StatusBadgeTone } from '@/components/common/StatusBadge';
import { AppTableExportOption } from '@/components/ui/AppTable';
import { ExportFormat, SubscriberType } from '@/utils/functions/Enums';

/** Maps UI subscriber sub-tab ids to API viewType enum values */
export const SUBSCRIBER_STATUS_TO_VIEW_TYPE: Record<SubscriberStatusTab, SubscriberType> = {
  'pending-approval': SubscriberType.PENDING_APPROVAL,
  'pending-commitment': SubscriberType.PENDING_COMMITMENT,
  'commitment-paid': SubscriberType.COMMITMENT_PAID,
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
  'commitment-paid': 'Commitment Paid',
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
 * Formats commitment equity as currency with percentage of total package value.
 *
 * @param commitmentValue - Equity commitment amount
 * @param totalValue - Total package/financing value
 * @returns Formatted string e.g. "₦90,000 (20%)"
 */
export const formatEquityPercent = (commitmentValue: number, totalValue: number): string => {
  const currency = formatInputFinancingCurrency(commitmentValue);
  if (totalValue <= 0) {
    return currency;
  }
  const percent = Math.round((commitmentValue / totalValue) * 100);
  return `${currency} (${percent}%)`;
};

/** Default payment channel when collecting commitment via wallet provider. */
export const DEFAULT_COMMITMENT_PAYMENT_CHANNEL = 1;

export const SUBSCRIPTION_APPROVAL_STATE = {
  APPROVED: 1,
  REJECTED: 2,
} as const;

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
