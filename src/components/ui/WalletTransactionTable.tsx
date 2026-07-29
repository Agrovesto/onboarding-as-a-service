import { Download, Loader2, Search } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';

import AppTable, { AppTableColumn } from './AppTable';
import { TablePaginationVariant } from './TablePagination';

export interface Transaction {
  id: string | number;
  date: string;
  description: string;
  type: string;
  amount: string | number;
  balanceAfter: string | number;
}

export type TransactionTypeFilter = 'all' | 'credit' | 'debit';

export interface TransactionFilters {
  type: TransactionTypeFilter;
  dateFrom: string; // yyyy-mm-dd
  dateTo: string;   // yyyy-mm-dd
  search: string;
}

export const DEFAULT_TRANSACTION_FILTERS: TransactionFilters = {
  type: 'all',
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
  /** Fired on any filter change (search debounced ~400ms). Parent should refetch page 1. */
  onFilterChange?: (filters: TransactionFilters) => void;

  /** Show the "Export" button. Off by default. */
  showExport?: boolean;
  /** Fired with current filters on Export click. Parent hits the export endpoint. */
  onExport?: (filters: TransactionFilters) => Promise<void> | void;
}

const typeOptions: { label: string; value: TransactionTypeFilter }[] = [
  { label: 'All Types', value: 'all' },
  { label: 'Credit', value: 'credit' },
  { label: 'Debit', value: 'debit' },
];

const transactionColumns: AppTableColumn<Transaction>[] = [
  { key: 'date', header: 'Date', accessor: 'date' },
  { key: 'description', header: 'Description', accessor: 'description' },
  { key: 'type', header: 'Type', accessor: 'type' },
  { key: 'amount', header: 'Amount', accessor: 'amount' },
  { key: 'balanceAfter', header: 'Balance After', accessor: 'balanceAfter' },
];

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
}) => {
  const serialNumberOffset = (currentPage - 1) * pageSize;

  const [internalFilters, setInternalFilters] = useState<TransactionFilters>(
    filters ?? DEFAULT_TRANSACTION_FILTERS
  );
  const [searchInput, setSearchInput] = useState(internalFilters.search);
  const [isExporting, setIsExporting] = useState(false);

  const activeFilters = filters ?? internalFilters;

  useEffect(() => {
    if (filters) {
      setInternalFilters(filters);
      setSearchInput(filters.search);
    }
  }, [filters]);

  const emitFilters = (next: TransactionFilters) => {
    setInternalFilters(next);
    onFilterChange?.(next);
  };

  const handleTypeChange = (type: TransactionTypeFilter) => {
    emitFilters({ ...activeFilters, type });
  };

  const handleDateFromChange = (dateFrom: string) => {
    emitFilters({ ...activeFilters, dateFrom });
  };

  const handleDateToChange = (dateTo: string) => {
    emitFilters({ ...activeFilters, dateTo });
  };

  useEffect(() => {
    if (searchInput === activeFilters.search) return;
    const timeout = setTimeout(() => {
      emitFilters({ ...activeFilters, search: searchInput });
    }, 400);
    return () => clearTimeout(timeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput]);

  const handleExport = async () => {
    if (!onExport || isExporting) return;
    setIsExporting(true);
    try {
      await onExport(activeFilters);
    } catch (error) {
      console.error('Error exporting transactions:', error);
      toast.error('Failed to export transactions');
    } finally {
      setIsExporting(false);
    }
  };

  const inputClass =
    'h-10 rounded-[10px] border border-[#e4e4e6] bg-white px-3 text-[13px] text-[#1e1e1e] outline-none transition-colors focus:border-[#059669]';

  return (
    <div className={className}>
      {(showFilters || showExport) && (
        <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {showFilters ? (
            <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <div className="relative flex-1 sm:max-w-[240px]">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#686868]" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search description"
                  className={`${inputClass} w-full pl-9`}
                  aria-label="Search transactions"
                />
              </div>

              <select
                value={activeFilters.type}
                onChange={(e) => handleTypeChange(e.target.value as TransactionTypeFilter)}
                className={`${inputClass} sm:w-[140px]`}
                aria-label="Filter by transaction type"
              >
                {typeOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>

              <div className="flex items-center gap-2">
                <input
                  type="date"
                  value={activeFilters.dateFrom}
                  onChange={(e) => handleDateFromChange(e.target.value)}
                  className={inputClass}
                  aria-label="From date"
                />
                <span className="text-[13px] text-[#686868]">to</span>
                <input
                  type="date"
                  value={activeFilters.dateTo}
                  onChange={(e) => handleDateToChange(e.target.value)}
                  className={inputClass}
                  aria-label="To date"
                />
              </div>
            </div>
          ) : (
            <div />
          )}

          {showExport && (
            <button
              type="button"
              onClick={handleExport}
              disabled={isExporting}
              className="inline-flex h-10 items-center justify-center gap-2 self-start rounded-[10px] border border-[#e4e4e6] bg-white px-4 text-[13px] font-medium text-[#1e1e1e] shadow-[0px_1px_2px_0px_rgba(16,24,40,0.05)] transition-colors hover:bg-[#fafafa] disabled:cursor-not-allowed disabled:opacity-60 lg:self-auto"
            >
              {isExporting ? (
                <Loader2 className="h-4 w-4 animate-spin text-[#686868]" />
              ) : (
                <Download className="h-4 w-4 text-[#686868]" />
              )}
              {isExporting ? 'Exporting...' : 'Export'}
            </button>
          )}
        </div>
      )}

      <AppTable<Transaction>
        columns={transactionColumns}
        data={transactions}
        rowKey={(item) => item.id}
        isLoading={isLoading}
        loadingMessage="Loading transactions..."
        emptyMessage={emptyMessage}
        showSerialNumber
        serialNumberOffset={serialNumberOffset}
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
    </div>
  );
};

export default WalletTransactionTable;