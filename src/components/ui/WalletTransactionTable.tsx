import React, { useState, useMemo } from 'react';
import TablePagination, { TablePaginationVariant } from './TablePagination';

    export interface Transaction {
        id: string | number;
        date: string;
        description: string;
        type: string;
        amount: string | number;
        balanceAfter: string | number;
    }

    export interface TransactionTableProps {
        /** Array of transaction items */
        transactions?: Transaction[];
        /** Number of items to display per page (default: 10) */
        pageSize?: number;
        /** Custom empty state message */
        emptyMessage?: string;
        /** Pagination component variant */
        paginationVariant?: TablePaginationVariant;
        /** Loading state flag */
        isLoading?: boolean;
        className?: string;
    }

    export const WalletTransactionTable: React.FC<TransactionTableProps> = ({
        transactions = [],
        pageSize = 10,
        emptyMessage = 'No transactions yet. Transaction history will appear here when available.',
        paginationVariant = 'numbered',
        isLoading = false,
        className = '',
    }) => {
        const [currentPage, setCurrentPage] = useState<number>(1);

        // Calculate total pages
        const totalPages = useMemo(() => {
            return Math.ceil(transactions.length / pageSize) || 1;
        }, [transactions.length, pageSize]);

        // Slice transactions for current page view
        const currentData = useMemo(() => {
            const start = (currentPage - 1) * pageSize;
            return transactions.slice(start, start + pageSize);
        }, [transactions, currentPage, pageSize]);

        // Handle page change safely
        const handlePageChange = (page: number) => {
            setCurrentPage(page);
        };

        return (
            <div className={`space-y-4 ${className}`.trim()}>
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-[13px] border-separate border-spacing-0">
                        <thead className="text-[#686868] bg-[#FAFAFA]">
                            <tr>
                                <th className="py-3 pl-4 pr-4 border-y border-l border-[#E4E4E6] rounded-l-xl"> S/n</th>
                                <th className="py-3 pr-4 border-y border-[#E4E4E6]">Date</th>
                                <th className="py-3 pr-4 border-y border-[#E4E4E6]">Description</th>
                                <th className="py-3 pr-4 border-y border-[#E4E4E6]">Type</th>
                                <th className="py-3 pr-4 border-y border-[#E4E4E6]">Amount</th>
                                <th className="py-3 pr-4 border-y border-r border-[#E4E4E6] rounded-r-xl">Balance After</th>
                            </tr>
                        </thead>
                        <tbody>
                            {isLoading ? (
                            <tr>
                                <td colSpan={6} className="py-8 text-center text-[#686868]">
                                Loading transactions...
                                </td>
                            </tr>
                            ) : currentData.length === 0 ? (
                            <tr>
                                <td colSpan={6} className="py-8 text-center text-[#686868]">
                                {emptyMessage}
                                </td>
                            </tr>
                            ) : (
                            currentData.map((item, idx) => {
                                // Calculate serial number according to current page offset
                                const serialNumber = (currentPage - 1) * pageSize + idx + 1;

                                return (
                                <tr key={item.id} className="border-b border-[#efeff3] hover:bg-[#fafafa]">
                                    <td className="py-3 pl-4 pr-4 text-[#686868]">{serialNumber}</td>
                                    <td className="py-3 pr-4 text-[#686868]">{item.date}</td>
                                    <td className="py-3 pr-4 text-[#686868]">{item.description}</td>
                                    <td className="py-3 pr-4 text-[#686868]">{item.type}</td>
                                    <td className="py-3 pr-4 text-[#686868]">{item.amount}</td>
                                    <td className="py-3 pr-4 text-[#686868]">{item.balanceAfter}</td>
                                </tr>
                                );
                            })
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Embedded Table Pagination */}
                {!isLoading && transactions.length > 0 && (
                    <div className="flex justify-end pt-2">
                    <TablePagination
                        pageNumber={currentPage}
                        totalPages={totalPages}
                        onPageChange={handlePageChange}
                        variant={paginationVariant}
                        disabled={isLoading}
                    />
                    </div>
                )}
            </div>
        );
    };

export default WalletTransactionTable;