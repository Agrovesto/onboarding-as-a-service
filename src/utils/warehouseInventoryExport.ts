import type { GetLocationInventoryResponse } from '@/services/organization/type';
import { exportTableToPdf } from '@/utils/exportTableToPdf';

export type InventoryExportRow = GetLocationInventoryResponse['data'][number];

const INVENTORY_EXPORT_HEADERS: string[] = [
  'SKU Code',
  'Batch Number',
  'Owner',
  'Type',
  'Quantity',
  'Storage Date',
  'Expiry Date',
  'Quality Grade',
];

/**
 * Infers a coarse owner type label from the raw inventory owner string.
 *
 * @param owner - Raw inventory owner from the API (may be null).
 * @returns Display label such as Organization, Membership, Farmer, or em dash.
 */
export function inferInventoryOwnerType(owner: string | null | undefined): string {
  const normalized = typeof owner === 'string' ? owner.trim().toLowerCase() : '';
  if (normalized === '') return '—';
  if (normalized.includes('org')) return 'Organization';
  if (normalized.includes('member')) return 'Membership';
  if (normalized.includes('farm')) return 'Farmer';
  return '—';
}

/**
 * @param owner - Raw inventory owner from the API (may be null).
 */
export function formatInventoryOwnerLabel(owner: string | null | undefined): string {
  const trimmed = typeof owner === 'string' ? owner.trim() : '';
  return trimmed !== '' ? trimmed : '—';
}

/**
 * Builds a single export row (CSV/PDF) from an inventory record.
 *
 * @param row - Inventory row from the API.
 * @returns Ordered cell values matching {@link INVENTORY_EXPORT_HEADERS}.
 */
export const buildInventoryExportRow = (row: InventoryExportRow): string[] => [
  row.productCode,
  row.batchNumber,
  formatInventoryOwnerLabel(row.inventoryOwner),
  inferInventoryOwnerType(row.inventoryOwner),
  `${row.quantity} ${row.quantityType}`.trim(),
  row.storageDate,
  row.expiryDate,
  row.qualityGrade,
];

/**
 * Triggers a browser download of inventory rows as CSV.
 *
 * @param rows - Inventory rows to export.
 * @param fileLabel - Used in the downloaded filename (e.g. location name or "all").
 */
export function exportInventoryRowsToCsv(rows: InventoryExportRow[], fileLabel: string): void {
  const lines = rows.map((row) =>
    buildInventoryExportRow(row)
      .map((cell) => `"${String(cell).replace(/"/g, '""')}"`)
      .join(','),
  );
  const blob = new Blob([[INVENTORY_EXPORT_HEADERS.join(','), ...lines].join('\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `inventory-${fileLabel.replace(/\s+/g, '-') || 'export'}.csv`;
  anchor.click();
  URL.revokeObjectURL(url);
}

/**
 * Generates and downloads a landscape PDF of inventory rows.
 *
 * Side effects: triggers a browser file download.
 *
 * @param rows - Inventory rows to export.
 * @param fileLabel - Used in the downloaded filename and PDF title.
 */
export const exportInventoryRowsToPdf = (
  rows: InventoryExportRow[],
  fileLabel: string,
): void => {
  const normalizedLabel = fileLabel.replace(/\s+/g, '-') || 'export';
  exportTableToPdf({
    title: `Inventory — ${fileLabel}`,
    headers: INVENTORY_EXPORT_HEADERS,
    rows: rows.map((row) => buildInventoryExportRow(row)),
    fileName: `inventory-${normalizedLabel}.pdf`,
    columnStyles: {
      0: { cellWidth: 70 },
      1: { cellWidth: 80 },
      2: { cellWidth: 90 },
      3: { cellWidth: 70 },
      4: { cellWidth: 70 },
      5: { cellWidth: 80 },
      6: { cellWidth: 80 },
      7: { cellWidth: 70 },
    },
  });
};
