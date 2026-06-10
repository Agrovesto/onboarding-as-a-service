import {
  formatInputFinancingCurrency,
  formatInputFinancingDate,
  formatSubscriptionTypeLabel,
} from './inputFinancingHelpers';

import type { GetSubscribersForInputFinancingResponse } from '@/services/organization/input-financing/inputfinancing.service.types';
import { exportTableToPdf } from '@/utils/exportTableToPdf';

type SubscriberRow = GetSubscribersForInputFinancingResponse['data'][number];

const TABLE_HEADERS: string[] = [
  'S/n',
  'Subscriber Name',
  'Type',
  'Created By',
  'Location',
  'Package',
  'Commitment',
  'Total Finance',
  'Date Submitted',
  'Status',
];

/**
 * Builds a single PDF table row from a subscriber record.
 *
 * @param row - Subscriber record from the API.
 * @param index - Zero-based row index used for the serial number column.
 * @param statusLabel - Human-readable status label for the active sub-tab.
 * @returns Ordered cell values matching {@link TABLE_HEADERS}.
 */
const buildSubscriberRow = (
  row: SubscriberRow,
  index: number,
  statusLabel: string,
): string[] => [
  String(index + 1),
  row.subscriberName,
  formatSubscriptionTypeLabel(row.subscriptionType),
  row.createdBy,
  row.location,
  row.packageName,
  formatInputFinancingCurrency(row.commitmentValue),
  formatInputFinancingCurrency(row.totalFinancingValue),
  formatInputFinancingDate(row.subscribedOn),
  statusLabel,
];

/**
 * Generates and downloads a landscape PDF of input financing subscribers.
 *
 * Side effects: triggers a browser file download.
 *
 * @param rows - Subscriber records to render.
 * @param statusLabel - Human-readable status label for the active sub-tab.
 * @param fileName - Filename for the downloaded PDF (with or without extension).
 */
export const exportSubscribersToPdf = (
  rows: SubscriberRow[],
  statusLabel: string,
  fileName: string,
): void => {
  exportTableToPdf({
    title: `${statusLabel} Subscriptions`,
    headers: TABLE_HEADERS,
    rows: rows.map((row, index) => buildSubscriberRow(row, index, statusLabel)),
    fileName,
    columnStyles: {
      0: { cellWidth: 32 },
      1: { cellWidth: 100 },
      2: { cellWidth: 60 },
      3: { cellWidth: 90 },
      4: { cellWidth: 90 },
      5: { cellWidth: 100 },
      6: { cellWidth: 80 },
      7: { cellWidth: 80 },
      8: { cellWidth: 80 },
      9: { cellWidth: 70 },
    },
  });
};
