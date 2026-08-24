import React, { useMemo, useState } from 'react';

import TablePagination from '@/components/common/TablePagination';
import {
  formatInputFinancingCurrency,
  formatInputFinancingDate,
} from '@/features/shared/InputFinancing/utils/inputFinancingHelpers';
import type { GetSubscriptionDetailForInputFinancingResponse } from '@/services/organization/input-financing/inputfinancing.service.types';

type RepaymentHistoryItem = GetSubscriptionDetailForInputFinancingResponse['data']['repaymentHistory'][number];

export interface RepaymentHistoryTabProps {
  repaymentHistory: RepaymentHistoryItem[];
  /** Empty-state message shown when there are no rows. */
  emptyMessage?: string;
}

const pageSize = 10;

const RepaymentHistoryTab: React.FC<RepaymentHistoryTabProps> = ({
  repaymentHistory,
  emptyMessage = 'No repayment history found.',
}) => {
  const [pageNumber, setPageNumber] = useState<number>(1);

  const totalPages = useMemo(
    () => Math.max(1, Math.ceil(repaymentHistory.length / pageSize)),
    [repaymentHistory.length],
  );

  const paginatedHistory = useMemo(
    () => repaymentHistory.slice((pageNumber - 1) * pageSize, pageNumber * pageSize),
    [repaymentHistory, pageNumber],
  );

  const handlePageChange = (nextPage: number): void => {
    if (nextPage < 1 || nextPage > totalPages) return;
    setPageNumber(nextPage);
  };

  if (repaymentHistory.length === 0) {
    return (
      <div className="p-4">
        <div className="overflow-x-auto rounded-[12px] border border-[#efeff3]">
          <table className="min-w-full">
            <thead className="bg-[#fafafa]">
              <tr>
                <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">S/n</th>
                <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">Date</th>
                <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">Amount(₦)</th>
                <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">Method</th>
                <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">
                  Recorded By
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#efeff3]">
              <tr>
                <td className="p-6 text-center text-[13px] text-[#686868]" colSpan={5}>
                  {emptyMessage}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4">
      <div className="overflow-x-auto rounded-[12px] border border-[#efeff3]">
        <table className="min-w-full">
          <thead className="bg-[#fafafa]">
            <tr>
              <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">S/n</th>
              <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">Date</th>
              <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">Amount(₦)</th>
              <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">Channel</th>
              <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">
                Recorded By
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#efeff3]">
            {paginatedHistory.map((row, index) => (
              <tr key={`${row.paymentDate}-${row.amountPaid}-${row.paymentMethod}-${row.recordedBy}-${index}`}>
                <td className="px-4 py-3 text-[13px] text-[#686868]">
                  {(pageNumber - 1) * pageSize + index + 1}
                </td>
                <td className="px-4 py-3 text-[13px] text-[#686868]">
                  {formatInputFinancingDate(row.paymentDate)}
                </td>
                <td className="px-4 py-3 text-[13px] text-[#686868]">
                  {formatInputFinancingCurrency(row.amountPaid)}
                </td>
                <td className="px-4 py-3 text-[13px] text-[#686868]">{row.paymentMethod}</td>
                <td className="px-4 py-3 text-[13px] text-[#686868]">{row.recordedBy}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <TablePagination
        pageNumber={pageNumber}
        totalPages={totalPages}
        onPageChange={handlePageChange}
      />
    </div>
  );
};

export default RepaymentHistoryTab;

