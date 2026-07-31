import React, { useMemo, useState } from 'react';

import TablePagination from '@/components/common/TablePagination';
import { formatInputFinancingCurrency } from '@/features/shared/InputFinancing/utils/inputFinancingHelpers';
import type { GetSubscriptionDetailForInputFinancingResponse } from '@/services/organization/input-financing/inputfinancing.service.types';

type InputBreakdownItem =
  GetSubscriptionDetailForInputFinancingResponse['data']['inputBreakdown'] extends
    | (infer Item)[]
    | null
    ? Item
    : never;

export interface PackageInputsBreakdownTabProps {
  /** Package input line items from the subscription detail API. */
  inputBreakdown: GetSubscriptionDetailForInputFinancingResponse['data']['inputBreakdown'];
}

const pageSize = 10;

const TABLE_HEADERS = ['S/n', 'Input Type', 'Quantity', 'Unit', 'Total Value'] as const;

/**
 * Agent POV pending-approval tab listing package input breakdown per Figma node 1674:78003.
 */
const PackageInputsBreakdownTab: React.FC<PackageInputsBreakdownTabProps> = ({ inputBreakdown }) => {
  const [pageNumber, setPageNumber] = useState<number>(1);

  const rows = useMemo(
    (): InputBreakdownItem[] => (Array.isArray(inputBreakdown) ? inputBreakdown : []),
    [inputBreakdown],
  );

  const totalPages = useMemo(
    () => Math.max(1, Math.ceil(rows.length / pageSize)),
    [rows.length],
  );

  const paginatedRows = useMemo(
    () => rows.slice((pageNumber - 1) * pageSize, pageNumber * pageSize),
    [rows, pageNumber],
  );

  const handlePageChange = (nextPage: number): void => {
    if (nextPage < 1 || nextPage > totalPages) return;
    setPageNumber(nextPage);
  };

  return (
    <div className="p-4">
      <div className="overflow-x-auto rounded-[12px] border border-[#efeff3]">
        <table className="min-w-full">
          <thead className="bg-[#fafafa]">
            <tr>
              {TABLE_HEADERS.map((header) => (
                <th
                  key={header}
                  className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]"
                >
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#efeff3]">
            {rows.length === 0 ? (
              <tr>
                <td className="p-6 text-center text-[13px] text-[#686868]" colSpan={5}>
                  No package inputs found.
                </td>
              </tr>
            ) : (
              paginatedRows.map((row, index) => (
                <tr key={`${row.inputName}-${row.quantity}-${row.unitCost}-${index}`}>
                  <td className="px-4 py-3 text-[13px] text-[#686868]">
                    {(pageNumber - 1) * pageSize + index + 1}
                  </td>
                  <td className="px-4 py-3 text-[13px] text-[#686868]">{row.inputName}</td>
                  <td className="px-4 py-3 text-[13px] text-[#686868]">{row.quantity}</td>
                  <td className="px-4 py-3 text-[13px] text-[#686868]">
                    {formatInputFinancingCurrency(row.unitCost)}
                  </td>
                  <td className="px-4 py-3 text-[13px] text-[#686868]">
                    {formatInputFinancingCurrency(row.totalCost)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {rows.length > 0 ? (
        <TablePagination
          pageNumber={pageNumber}
          totalPages={totalPages}
          onPageChange={handlePageChange}
        />
      ) : null}
    </div>
  );
};

export default PackageInputsBreakdownTab;
