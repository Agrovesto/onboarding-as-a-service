import type { InputFinancingPov } from '../config/inputFinancingPov';
import {
  getSubscriberExportHeaders,
  getSubscriberTableColumns,
  type SubscriberTableColumnId,
} from '../config/subscriberTableConfig';

import {
  formatInputFinancingCurrency,
  formatInputFinancingDate,
  formatSubscriptionTypeLabel,
} from './inputFinancingHelpers';


import type { GetSubscribersForInputFinancingResponse } from '@/services/organization/input-financing/inputfinancing.service.types';
import { exportTableToPdf } from '@/utils/exportTableToPdf';

type SubscriberRow = GetSubscribersForInputFinancingResponse['data'][number];

/**
 * Builds a single PDF table row from a subscriber record for the given POV.
 *
 * @param row - Subscriber record from the API.
 * @param index - Zero-based row index used for the serial number column.
 * @param statusLabel - Human-readable status label for the active sub-tab.
 * @param pov - Organization or agent point of view.
 * @returns Ordered cell values matching export headers for the POV.
 */
const buildSubscriberExportRow = (
  row: SubscriberRow,
  index: number,
  statusLabel: string,
  pov: InputFinancingPov,
): string[] => {
  const valuesByColumn: Record<SubscriberTableColumnId, string> = {
    sn: String(index + 1),
    subscriberName: row.subscriberName,
    type: formatSubscriptionTypeLabel(row.subscriptionType),
    createdBy: row.createdBy,
    location: row.location,
    package: row.packageName,
    commitment: formatInputFinancingCurrency(row.commitmentValue),
    totalFinancing: formatInputFinancingCurrency(row.totalFinancingValue),
    dateSubmitted: formatInputFinancingDate(row.subscribedOn),
    status: statusLabel,
    action: '',
  };

  return getSubscriberTableColumns(pov)
    .filter((column) => column.id !== 'action')
    .map((column) => valuesByColumn[column.id]);
};

/**
 * Generates and downloads a landscape PDF of input financing subscribers.
 *
 * Side effects: triggers a browser file download.
 *
 * @param rows - Subscriber records to render.
 * @param statusLabel - Human-readable status label for the active sub-tab.
 * @param fileName - Filename for the downloaded PDF (with or without extension).
 * @param pov - Organization or agent point of view.
 */
export const exportSubscribersToPdf = (
  rows: SubscriberRow[],
  statusLabel: string,
  fileName: string,
  pov: InputFinancingPov = 'organization',
): void => {
  const headers = getSubscriberExportHeaders(pov);
  const columnStyles: Record<number, { cellWidth: number }> = {};
  headers.forEach((_, index) => {
    columnStyles[index] = { cellWidth: index === 1 ? 100 : 80 };
  });

  exportTableToPdf({
    title: `${statusLabel} Subscriptions`,
    headers,
    rows: rows.map((row, index) => buildSubscriberExportRow(row, index, statusLabel, pov)),
    fileName,
    columnStyles,
  });
};
