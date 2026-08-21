import { SquarePen } from 'lucide-react';
import { useMemo, useState } from 'react';

import EditInstallmentPaymentDateModal from '../components/EditInstallmentPaymentDateModal';

import AppTable, { type AppTableColumn } from '@/components/ui/AppTable';
import {
  formatInputFinancingCurrency,
  formatInputFinancingDate,
  formatInputFinancingOrdinalDate,
} from '@/features/shared/InputFinancing/utils/inputFinancingHelpers';
import type { GetPackagesDetailsResponse } from '@/services/organization/input-financing/inputfinancing.service.types';

type RepaymentBreakdownRow = GetPackagesDetailsResponse['data']['repaymentBreakdown'][number];

export interface RepaymentBreakdownTabProps {
  packageId: number;
  /** Installment schedule from package detail */
  repaymentBreakdown: RepaymentBreakdownRow[];
  /** Called after a successful due-date update */
  onRefresh: () => void;
}

const editButtonClass =
  'inline-flex bg-white items-center gap-1.5 rounded-[10px] border border-[#e8e8e8] bg-white px-3 py-1.5 text-[13px] font-medium text-[#686868] hover:bg-[#f6f6f6]';

/**
 * Repayment Breakdown tab listing package installment schedule with edit due-date actions.
 */
const RepaymentBreakdownTab: React.FC<RepaymentBreakdownTabProps> = ({
  packageId,
  repaymentBreakdown,
  onRefresh,
}) => {
  const [editTarget, setEditTarget] = useState<RepaymentBreakdownRow | null>(null);

  const rows = useMemo(
    () => (Array.isArray(repaymentBreakdown) ? repaymentBreakdown : []),
    [repaymentBreakdown],
  );

  const columns = useMemo((): AppTableColumn<RepaymentBreakdownRow>[] => {
    return [
      {
        key: 'installmentNumber',
        header: 'Installment',
        render: (row) => row.installmentNumber,
      },
      {
        key: 'dueDate',
        header: 'Due Date',
        render: (row) => formatInputFinancingDate(row.dueDate),
      },
      {
        key: 'amountToPay',
        header: 'Amount',
        render: (row) => formatInputFinancingCurrency(row.amountToPay),
      },
      {
        key: 'gracePeriodDeadline',
        header: 'Grace Period',
        render: (row) => formatInputFinancingOrdinalDate(row.gracePeriodDeadline),
      },
      {
        key: 'actions',
        header: 'Action',
        headerClassName: 'text-center',
        cellClassName: 'text-center',
        render: (row) => (
          <button
            type="button"
            onClick={() => setEditTarget(row)}
            className={editButtonClass}
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M4.76675 11.5666L11.5666 4.76675C11.8846 4.44869 12.0437 4.28966 12.1287 4.1181C12.2905 3.7917 12.2905 3.40847 12.1287 3.08206C12.0437 2.91051 11.8846 2.75148 11.5666 2.43342C11.2485 2.11535 11.0895 1.95632 10.9179 1.87131C10.5915 1.70956 10.2083 1.70956 9.88188 1.87131C9.71032 1.95632 9.5513 2.11535 9.23327 2.43342L2.43342 9.23323C2.09621 9.5704 1.92761 9.73904 1.83881 9.95342C1.75 10.1678 1.75 10.4063 1.75 10.8831V12.2499H3.11683C3.59371 12.2499 3.83215 12.2499 4.04655 12.1612C4.26095 12.0724 4.42955 11.9037 4.76675 11.5666Z" stroke="#686868" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" />
              <path d="M7 12.25H10.5" stroke="#686868" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" />
              <path d="M8.45801 3.20898L10.7913 5.54232" stroke="#686868" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" />
            </svg>

            Edit Payment Date
          </button>
        ),
      },
    ];
  }, []);

  return (
    <div className="p-4">
      <div className="overflow-x-auto">
        <AppTable<RepaymentBreakdownRow>
          columns={columns}
          data={rows}
          rowKey={(row) => row.installmentNumber}
          emptyMessage="No repayment breakdown found."
        />
      </div>

      <EditInstallmentPaymentDateModal
        isOpen={editTarget != null}
        onClose={() => setEditTarget(null)}
        packageId={packageId}
        installmentNumber={editTarget?.installmentNumber ?? 0}
        initialDueDate={editTarget?.dueDate}
        onSuccess={onRefresh}
      />
    </div>
  );
};

export default RepaymentBreakdownTab;
