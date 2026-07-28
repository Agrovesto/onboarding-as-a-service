import React from 'react';
import TablePagination from './TablePagination';
import {TablePaginationProps} from './TablePagination';
/**
 * Column definition for DataTable.
 *
 * - `render` gives you full control over the cell (icons, badges, dropdowns,
 *   action buttons, anything). If omitted, `accessor` is used instead.
 * - `accessor` can be a key of the row object, or a function for simple
 *   derived values that don't need custom markup.
 */
export interface DataTableColumn<T> {
    /** Unique key for the column (also used as React key) */
    key: string;
    /** Column header label */
    header: React.ReactNode;
    /** Full control over cell rendering (row, row index, absolute serial number) */
    render?: (row: T, index: number, serialNumber: number) => React.ReactNode;
    /** Simpler alternative to `render` when no custom markup is needed */
    accessor?: keyof T | ((row: T) => React.ReactNode);
    /** Extra classes for every <td> in this column */
    cellClassName?: string;
    /** Extra classes for the <th> */
    headerClassName?: string;
    /** Width hint, e.g. 'w-32' */
    width?: string;
}

export interface DataTableProps<T> {
    columns: DataTableColumn<T>[];
    data: T[];
    /** Unique key extractor for each row */
    rowKey: (row: T, index: number) => string | number;

    isLoading?: boolean;
    loadingMessage?: React.ReactNode;

    emptyMessage?: React.ReactNode;

    /** Show a leading "S/n" column with an auto-incrementing serial number */
    showSerialNumber?: boolean;
    /** Column header label for the serial number column */
    serialNumberHeader?: React.ReactNode;
    /** Offset to add to the serial number, e.g. (currentPage - 1) * pageSize */
    serialNumberOffset?: number;

    onRowClick?: (row: T, index: number) => void;

    /** Optional pagination footer, rendered only when data is non-empty and not loading */
    pagination?: TablePaginationProps;

    /** Extra classes appended to the outer wrapper */
    className?: string;
    /** Extra classes appended to each row */
    rowClassName?: string | ((row: T, index: number) => string);
}

function getCellContent<T>(
    column: DataTableColumn<T>,
    row: T,
    index: number,
    serialNumber: number
): React.ReactNode {
    if (column.render) return column.render(row, index, serialNumber);
    if (typeof column.accessor === 'function') return column.accessor(row);
    if (column.accessor) return (row as any)[column.accessor];
    return null;
}

/**
 * Shared table component used across the app for wallets, transactions,
 * and any other tabular data. Pass `columns` to control what's shown,
 * including custom action buttons, dropdowns, badges, or icons via `render`.
 *
 * @example
 * <DataTable
 *   columns={[
 *     {
 *       key: 'name',
 *       header: 'Wallet Name',
 *       render: (w) => (
 *         <div className="flex items-center gap-2">
 *           <img src={w.iconUrl} className="w-5 h-5 rounded-full" alt="" />
 *           <span>{w.name}</span>
 *         </div>
 *       ),
 *     },
 *     { key: 'balance', header: 'Current Balance', accessor: 'balance' },
 *     {
 *       key: 'actions',
 *       header: 'Action',
 *       render: (w) => (
 *         <button type="button" onClick={() => topUp(w.id)}>
 *           Top Up
 *         </button>
 *       ),
 *     },
 *   ]}
 *   data={wallets}
 *   rowKey={(w) => w.id}
 *   showSerialNumber
 *   serialNumberOffset={(currentPage - 1) * pageSize}
 *   emptyMessage="No wallets yet. Create a wallet to get started."
 *   pagination={{
 *     pageNumber: currentPage,
 *     totalPages: totalPages,
 *     onPageChange: (page) => setCurrentPage(page),
 *     variant: 'numbered',
 *   }}
 * />
 */


export function DataTable<T>({
    columns,
    data,
    rowKey,
    isLoading = false,
    loadingMessage = 'Loading...',
    emptyMessage = 'No records found.',
    showSerialNumber = false,
    serialNumberHeader = 'S/n',
    serialNumberOffset = 0,
    onRowClick,
    pagination,
    className = '',
    rowClassName = '',
}: DataTableProps<T>) {
    const colSpan = columns.length + (showSerialNumber ? 1 : 0);

    return (
        <div className={className}>
            <table className="w-full text-left text-[13px] border-separate border-spacing-0">
                <thead className="text-[#686868] bg-[#FAFAFA]">
                    <tr>
                        {showSerialNumber && (
                        <th className="py-3 pl-4 pr-4 border-y border-l border-[#E4E4E6] font-normal rounded-l-xl">
                            {serialNumberHeader}
                        </th>
                        )}
                        {columns.map((column, colIdx) => {
                        //styling to enable border radius on edges of table header
                        const isFirst = !showSerialNumber && colIdx === 0;
                        const isLast = colIdx === columns.length - 1;
                        return (
                            <th
                                key={column.key}
                                className={`py-3 pr-4 border-y border-[#E4E4E6] font-normal ${
                                    isFirst ? 'pl-4 border-l rounded-l-xl' : ''
                                } ${isLast ? 'border-r rounded-r-xl' : ''} ${
                                    column.width ?? ''
                                } ${column.headerClassName ?? ''}`}
                            >
                                {column.header}
                            </th>
                        );
                        })}
                    </tr>
                </thead>
                <tbody>
                    {isLoading ? (
                        <tr>
                            <td colSpan={colSpan} className="py-8 text-center text-[#686868]">
                                {loadingMessage}
                            </td>
                        </tr>
                    ) : data.length === 0 ? (
                        <tr>
                            <td colSpan={colSpan} className="py-8 text-center text-[#686868]">
                                {emptyMessage}
                            </td>
                        </tr>
                    ) : (
                        data.map((row, idx) => {
                            const serialNumber = serialNumberOffset + idx + 1;
                            const computedRowClassName = typeof rowClassName === 'function' ? rowClassName(row, idx) : rowClassName;

                            return (
                                <tr
                                key={rowKey(row, idx)}
                                onClick={onRowClick ? () => onRowClick(row, idx) : undefined}
                                className={`border-b border-[#efeff3] hover:bg-[#fafafa] ${
                                    onRowClick ? 'cursor-pointer' : ''
                                } ${computedRowClassName}`}
                                >
                                {showSerialNumber && (
                                    <td className="py-3 pl-4 pr-4 text-[#686868]">{serialNumber}</td>
                                )}
                                {columns.map((column) => (
                                    <td
                                    key={column.key}
                                    className={`py-3 pr-4 text-[#686868] ${column.cellClassName ?? ''}`}
                                    >
                                    {getCellContent(column, row, idx, serialNumber)}
                                    </td>
                                ))}
                                </tr>
                            );
                        })
                    )}
                </tbody>
            </table>

            {!isLoading && data.length > 0 && pagination && (
            <div className="flex justify-end pt-2">
                <TablePagination
                pageNumber={pagination.pageNumber}
                totalPages={pagination.totalPages}
                onPageChange={pagination.onPageChange}
                variant={pagination.variant}
                disabled={pagination.disabled ?? isLoading}
                />
            </div>
            )}
        </div>
    );
}

export default DataTable;