import type { InputFinancingPov } from '../config/inputFinancingPov';
import {
  getSubscriberExportHeaders,
  getSubscriberTableColumns,
} from '../config/subscriberTableConfig';

import { getSubscriberListCellValue } from './subscriberListTableCells';

import type { GetSubscribersForInputFinancingResponse } from '@/services/organization/input-financing/inputfinancing.service.types';
import { exportTableToPdf } from '@/utils/exportTableToPdf';

type SubscriberRow = GetSubscribersForInputFinancingResponse['data'][number];

/**
 * Builds a single PDF table row from a subscribers list API record.
 *
 * @param row - Subscriber list row.
 * @param index - Zero-based row index used for the serial number column.
 * @param statusLabel - Human-readable status label for the active sub-tab.
 * @param pov - Organization or agent point of view.
 * @param activeStatusTab - Optional status tab used for column selection.
 * @returns Ordered cell values matching export headers.
 */
const buildSubscriberExportRow = (
  row: SubscriberRow,
  index: number,
  statusLabel: string,
  pov: InputFinancingPov,
  activeStatusTab?: Parameters<typeof getSubscriberTableColumns>[1],
): string[] =>
  getSubscriberTableColumns(pov, activeStatusTab)
    .filter((column) => column.id !== 'action')
    .map((column) =>
      getSubscriberListCellValue(column.id, row, {
        serialNumber: index + 1,
        statusLabel,
      }),
    );

/**
 * Generates and downloads a landscape PDF of input financing subscribers.
 *
 * Side effects: triggers a browser file download.
 *
 * @param rows - Subscriber list records to render.
 * @param statusLabel - Human-readable status label for the active sub-tab.
 * @param fileName - Filename for the downloaded PDF (with or without extension).
 * @param pov - Organization or agent point of view.
 * @param activeStatusTab - Optional status tab used for column selection.
 */
export const exportSubscribersToPdf = (
  rows: SubscriberRow[],
  statusLabel: string,
  fileName: string,
  pov: InputFinancingPov = 'organization',
  activeStatusTab?: Parameters<typeof getSubscriberTableColumns>[1],
): void => {
  const headers = getSubscriberExportHeaders(pov, activeStatusTab);
  const columnStyles: Record<number, { cellWidth: number }> = {};
  headers.forEach((_, index) => {
    columnStyles[index] = { cellWidth: index === 1 ? 100 : 80 };
  });

  exportTableToPdf({
    title: `${statusLabel} Subscriptions`,
    headers,
    rows: rows.map((row, index) =>
      buildSubscriberExportRow(row, index, statusLabel, pov, activeStatusTab),
    ),
    fileName,
    columnStyles,
  });
};
