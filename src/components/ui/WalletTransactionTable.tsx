// src/components/ui/WalletTransactionTable.tsx
import React, { useState } from 'react';

import AppTable, { AppTableColumn, AppTableExportConfig, AppTableFilterConfig } from './AppTable';
import { TablePaginationVariant } from './TablePagination';

export interface Transaction {
  id: string | number;
  date: string;
  description: string;
  type: string;
  amount: string | number;
  balanceAfter: string | number;
}

export type TransactionTypeFilter = '' | '1' | '2';
export type TransactionExportFormat = 'csv' | 'pdf';

export interface TransactionFilters {
  type: TransactionTypeFilter;
  dateFrom: string;
  dateTo: string;
  search: string;
}

export const DEFAULT_TRANSACTION_FILTERS: TransactionFilters = {
  type: '',
  dateFrom: '',
  dateTo: '',
  search: '',
};

export interface TransactionTableProps {
  /** Array of transaction items for the current page */
  transactions?: Transaction[];
  /** Number of items displayed per page */
  pageSize?: number;
  /** Current active page number (1-indexed) */
  currentPage?: number;
  /** Total number of pages returned by server */
  totalPages?: number;
  /** Callback triggered when user clicks a pagination page */
  onPageChange?: (page: number) => void;
  /** Custom empty state message */
  emptyMessage?: string;
  /** Pagination component variant */
  paginationVariant?: TablePaginationVariant;
  /** Loading state flag */
  isLoading?: boolean;
  className?: string;

  /** Show the filter bar (type, date range, search). Off by default. */
  showFilters?: boolean;
  /** Controlled filter values; if omitted, managed internally. */
  filters?: TransactionFilters;
  /** Fired on any filter change (search debounced ~400ms by AppTable). Parent should refetch page 1. */
  onFilterChange?: (filters: TransactionFilters) => void;

  /** Show the "Export" button. Off by default. */
  showExport?: boolean;
  /** Fired with current filters + chosen format. Parent builds the actual file. */
  onExport?: (filters: TransactionFilters, format: TransactionExportFormat) => Promise<void> | void;
  /** Restrict which formats are offered. Defaults to both. */
  exportFormats?: TransactionExportFormat[];
}

const typeOptions = [
  { label: 'All Types', value: '' },
  { label: 'Credit', value: '1' },
  { label: 'Debit', value: '2' },
];

const transactionColumns: AppTableColumn<Transaction>[] = [
  { key: 'date', header: 'Date', accessor: 'date' },
  { key: 'description', header: 'Description', accessor: 'description' },
  { key: 'type', header: 'Type', accessor: 'type' },
  { key: 'amount', header: 'Amount', accessor: 'amount' },
  { key: 'balanceAfter', header: 'Balance After', accessor: 'balanceAfter' },
];

const EXPORT_LABELS: Record<TransactionExportFormat, string> = {
  csv: 'Export as CSV',
  pdf: 'Export as PDF',
};

export const WalletTransactionTable: React.FC<TransactionTableProps> = ({
  transactions = [],
  pageSize = 10,
  currentPage = 1,
  totalPages = 1,
  onPageChange,
  emptyMessage = 'No transactions yet. Transaction history will appear here when available.',
  paginationVariant = 'numbered',
  isLoading = false,
  className = '',
  showFilters = false,
  filters,
  onFilterChange,
  showExport = false,
  onExport,
  exportFormats = ['csv', 'pdf'],
}) => {
  const serialNumberOffset = (currentPage - 1) * pageSize;

  const [internalFilters, setInternalFilters] = useState<TransactionFilters>(
    filters ?? DEFAULT_TRANSACTION_FILTERS
  );
  const activeFilters = filters ?? internalFilters;

  const emitFilters = (next: TransactionFilters) => {
    setInternalFilters(next);
    onFilterChange?.(next);
  };

  const filterConfig: AppTableFilterConfig<TransactionFilters> | undefined = showFilters
    ? {
        values: activeFilters,
        onChange: emitFilters,
        fields: [
          { key: 'search', type: 'search', placeholder: 'Search description', debounceMs: 400 },
          { key: 'type', type: 'select', label: 'Filter by transaction type', options: typeOptions },
          { key: 'date', type: 'dateRange', label: 'Date', fromKey: 'dateFrom', toKey: 'dateTo' },
        ],
      }
    : undefined;

  const exportConfig: AppTableExportConfig<TransactionFilters> | undefined =
    showExport && onExport
      ? {
          formats: exportFormats.map((f) => ({ label: EXPORT_LABELS[f], value: f })),
          onExport: (f, format) => onExport(f, format as TransactionExportFormat),
        }
      : undefined;

  return (
    <AppTable<Transaction, TransactionFilters>
      className={className}
      columns={transactionColumns}
      data={transactions}
      rowKey={(item) => item.id}
      isLoading={isLoading}
      loadingMessage="Loading transactions..."
      emptyMessage={emptyMessage}
      showSerialNumber
      serialNumberOffset={serialNumberOffset}
      filterConfig={filterConfig}
      exportConfig={exportConfig}
      pagination={
        onPageChange
          ? {
              pageNumber: currentPage,
              totalPages: totalPages,
              onPageChange: onPageChange,
              variant: paginationVariant,
              disabled: isLoading,
            }
          : undefined
      }
    />
  );

  
};

export default WalletTransactionTable;