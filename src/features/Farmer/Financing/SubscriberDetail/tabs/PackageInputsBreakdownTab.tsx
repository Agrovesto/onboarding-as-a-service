import React, { useMemo, useState } from 'react';

import AppTable, { type AppTableColumn } from '@/components/ui/AppTable';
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

const PAGE_SIZE = 10;

const COLUMNS: AppTableColumn<InputBreakdownItem>[] = [
  {
    key: 'inputName',
    header: 'Input Type',
    render: (row) => row.inputName,
  },
  {
    key: 'quantity',
    header: 'Quantity',
    render: (row) => row.quantity,
  },
  {
    key: 'unitCost',
    header: 'Unit',
    render: (row) => row.unitCost? formatInputFinancingCurrency(row.unitCost): formatInputFinancingCurrency(row.unitPrice ?? 0),
  },
  {
    key: 'totalCost',
    header: 'Total Value',
    render: (row) => formatInputFinancingCurrency(row.totalCost),
  },
];

/**
 * Agent POV pending-approval tab listing package input breakdown per Figma node 1674:78003.
 */
const PackageInputsBreakdownTab: React.FC<PackageInputsBreakdownTabProps> = ({
  inputBreakdown,
}) => {
  const [pageNumber, setPageNumber] = useState<number>(1);

  const rows = useMemo(
    (): InputBreakdownItem[] => (Array.isArray(inputBreakdown) ? inputBreakdown : []),
    [inputBreakdown],
  );

  const totalPages = useMemo(
    () => Math.max(1, Math.ceil(rows.length / PAGE_SIZE)),
    [rows.length],
  );

  const paginatedRows = useMemo(
    () => rows.slice((pageNumber - 1) * PAGE_SIZE, pageNumber * PAGE_SIZE),
    [rows, pageNumber],
  );

  const handlePageChange = (nextPage: number): void => {
    if (nextPage < 1 || nextPage > totalPages) return;
    setPageNumber(nextPage);
  };

  return (
    <div className="p-4">
      <div className="overflow-x-auto">
        <AppTable<InputBreakdownItem>
          columns={COLUMNS}
          data={paginatedRows}
          rowKey={(row, index) => `${row.inputName}-${row.quantity}-${row.unitCost}-${index}`}
          emptyMessage="No package inputs found."
          showSerialNumber
          serialNumberOffset={(pageNumber - 1) * PAGE_SIZE}
          pagination={
            rows.length > 0
              ? {
                  pageNumber,
                  totalPages,
                  onPageChange: handlePageChange,
                }
              : undefined
          }
        />
      </div>
    </div>
  );
};

export default PackageInputsBreakdownTab;
