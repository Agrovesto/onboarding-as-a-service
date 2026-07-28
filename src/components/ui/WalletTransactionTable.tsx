import React from 'react';
import DataTable, { DataTableColumn } from './DataTable';
import { TablePaginationVariant } from './TablePagination';

export interface Transaction {
  id: string | number;
  date: string;
  description: string;
  type: string;
  amount: string | number;
  balanceAfter: string | number;
}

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
}

const transactionColumns: DataTableColumn<Transaction>[] = [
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
}) => {
  const serialNumberOffset = (currentPage - 1) * pageSize;

  return (
    <DataTable<Transaction>
      columns={transactionColumns}
      data={transactions}
      rowKey={(item) => item.id}
      isLoading={isLoading}
      loadingMessage="Loading transactions..."
      emptyMessage={emptyMessage}
      showSerialNumber
      serialNumberOffset={serialNumberOffset}
      className={className}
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