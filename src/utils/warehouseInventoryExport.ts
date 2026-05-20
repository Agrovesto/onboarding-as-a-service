import type { GetLocationInventoryResponse } from '@/services/organization/type';

export type InventoryExportRow = GetLocationInventoryResponse['data'][number];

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
 * Triggers a browser download of inventory rows as CSV.
 *
 * @param rows - Inventory rows to export.
 * @param fileLabel - Used in the downloaded filename (e.g. location name or "all").
 */
export function exportInventoryRowsToCsv(rows: InventoryExportRow[], fileLabel: string): void {
  const headers = [
    'SKU Code',
    'Batch Number',
    'Owner',
    'Type',
    'Quantity',
    'Storage Date',
    'Expiry Date',
    'Quality Grade',
  ];
  const lines = rows.map((row) =>
    [
      row.productCode,
      row.batchNumber,
      formatInventoryOwnerLabel(row.inventoryOwner),
      inferInventoryOwnerType(row.inventoryOwner),
      `${row.quantity} ${row.quantityType}`.trim(),
      row.storageDate,
      row.expiryDate,
      row.qualityGrade,
    ]
      .map((cell) => `"${String(cell).replace(/"/g, '""')}"`)
      .join(','),
  );
  const blob = new Blob([[headers.join(','), ...lines].join('\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `inventory-${fileLabel.replace(/\s+/g, '-') || 'export'}.csv`;
  anchor.click();
  URL.revokeObjectURL(url);
}
