import moment from 'moment';

import { nairaFormatter } from '@/features/Organization/FarmersManagement/organizationFarmerFormatters';
import type { OrganizationFarmerSalesHistoryItem } from '@/services/organization/type';
import { exportTableToPdf } from '@/utils/exportTableToPdf';

const SALES_HISTORY_HEADERS: string[] = [
  'S/n',
  'Date',
  'Product Sold',
  'Quantity',
  'Unit Price',
  'Total Value',
  'Payment Status',
];

/** Formats a sales history date for table display and exports. */
export const formatSalesTableDate = (dateString: string | undefined): string => {
  if (!dateString) return 'N/A';
  return moment(dateString).format('D MMM, YYYY');
};

/** Resolves the best available date field on a sales history row. */
export const getSalesRowRawDate = (
  row: OrganizationFarmerSalesHistoryItem,
): string | undefined => row.timeStamp ?? row.transactionDate ?? row.date;

/** Resolves the product label shown in sales history tables. */
export const getDisplayProductSold = (row: OrganizationFarmerSalesHistoryItem): string =>
  row.productSold ?? row.inputType ?? row.transactionType ?? 'N/A';

/** Resolves the numeric total value from a sales history row. */
export const getTotalValueNumber = (
  row: OrganizationFarmerSalesHistoryItem,
): number | undefined => {
  if (typeof row.totalValue === 'number') return row.totalValue;
  if (typeof row.amount === 'number') return row.amount;
  return undefined;
};

/** Resolves unit price from explicit value or total/quantity. */
export const getDisplayUnitPriceNumber = (
  row: OrganizationFarmerSalesHistoryItem,
): number | undefined => {
  if (typeof row.unitPrice === 'number') return row.unitPrice;
  const total = getTotalValueNumber(row);
  const qty = row.quantity;
  if (typeof total === 'number' && typeof qty === 'number' && qty !== 0) {
    return total / qty;
  }
  return undefined;
};

/** Resolves the payment status label for display and exports. */
export const getPaymentStatusLabel = (row: OrganizationFarmerSalesHistoryItem): string =>
  row.paymentStatus ?? row.status ?? 'N/A';

const escapeCsvCell = (value: string): string => {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
};

/**
 * Builds a single export row (CSV/PDF) from a sales history record.
 *
 * @param row - Sales history record from the API.
 * @param index - Zero-based row index used for the serial number column.
 * @returns Ordered cell values matching {@link SALES_HISTORY_HEADERS}.
 */
export const buildSalesHistoryExportRow = (
  row: OrganizationFarmerSalesHistoryItem,
  index: number,
): string[] => {
  const dateRaw = getSalesRowRawDate(row);
  const qty =
    typeof row.quantity === 'number' ? `${row.quantity.toLocaleString('en-NG')} Units` : 'N/A';
  const unit = getDisplayUnitPriceNumber(row);
  const total = getTotalValueNumber(row);

  return [
    String(index + 1),
    formatSalesTableDate(dateRaw),
    getDisplayProductSold(row),
    qty,
    typeof unit === 'number' ? nairaFormatter.format(unit) : 'N/A',
    typeof total === 'number' ? nairaFormatter.format(total) : 'N/A',
    getPaymentStatusLabel(row),
  ];
};

/**
 * Triggers a browser download of sales history rows as CSV.
 *
 * Side effects: creates a temporary object URL and invokes a file download.
 *
 * @param rows - Sales history rows to export.
 * @param farmerUserId - Farmer identifier used in the downloaded filename.
 */
export const exportSalesHistoryToCsv = (
  rows: OrganizationFarmerSalesHistoryItem[],
  farmerUserId: string,
): void => {
  const lines = rows.map((row, index) =>
    buildSalesHistoryExportRow(row, index)
      .map((cell) => escapeCsvCell(cell))
      .join(','),
  );
  const csvContent = [SALES_HISTORY_HEADERS.map((header) => escapeCsvCell(header)).join(','), ...lines].join(
    '\n',
  );
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `sales-history-${farmerUserId || 'farmer'}.csv`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
};

/**
 * Generates and downloads a landscape PDF of farmer sales history rows.
 *
 * Side effects: triggers a browser file download.
 *
 * @param rows - Sales history rows to export.
 * @param farmerUserId - Farmer identifier used in the downloaded filename.
 */
export const exportSalesHistoryToPdf = (
  rows: OrganizationFarmerSalesHistoryItem[],
  farmerUserId: string,
): void => {
  exportTableToPdf({
    title: 'Sales History',
    headers: SALES_HISTORY_HEADERS,
    rows: rows.map((row, index) => buildSalesHistoryExportRow(row, index)),
    fileName: `sales-history-${farmerUserId || 'farmer'}.pdf`,
    columnStyles: {
      0: { cellWidth: 32 },
      1: { cellWidth: 80 },
      2: { cellWidth: 100 },
      3: { cellWidth: 70 },
      4: { cellWidth: 80 },
      5: { cellWidth: 80 },
      6: { cellWidth: 90 },
    },
  });
};
