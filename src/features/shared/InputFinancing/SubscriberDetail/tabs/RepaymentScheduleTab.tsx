import { Loader2 } from 'lucide-react';
import React, { useMemo } from 'react';

import StatusBadge, { type StatusBadgeTone } from '@/components/common/StatusBadge';
import AppTable, { type AppTableColumn } from '@/components/ui/AppTable';
import {
  formatInputFinancingCurrency,
  formatInputFinancingDate,
  resolveRepaymentScheduleStatusLabel,
} from '@/features/shared/InputFinancing/utils/inputFinancingHelpers';
import type { RepaymentScheduleItem } from '@/services/organization/input-financing/inputfinancing.service.types';

export interface RepaymentScheduleTabProps {
  /** Installment rows returned by the repayment schedule API. */
  schedule: RepaymentScheduleItem[];
  /** Whether schedule data is loading. */
  loading?: boolean;
  /** Optional fetch error message. */
  error?: string | null;
  /** Determines which column layout to render. Farmers see a simplified "Amount" column instead of the expected/paid/outstanding breakdown. Defaults to 'agent'. */
  viewerRole?: 'agent' | 'farmer';
}

/**
 * Resolves badge tone for an installment status label.
 *
 * @param status - Display status label (Paid, Partial, or Pending).
 * @returns Status badge tone for paid vs outstanding installments.
 */
const getInstallmentStatusTone = (status: string): StatusBadgeTone => {
  const normalized = status.trim().toLowerCase();
  if (normalized === 'paid') {
    return 'active';
  }
  return 'partial';
};

/**
 * Shared repayment schedule table for input-financing subscriber detail views.
 */
const RepaymentScheduleTab: React.FC<RepaymentScheduleTabProps> = ({
  schedule,
  loading = false,
  error = null,
  viewerRole = 'agent',
}) => {
  const rows = useMemo(
    () => (Array.isArray(schedule) ? schedule : []),
    [schedule],
  );

  const isFarmerView = viewerRole === 'farmer';

  const columns = useMemo((): AppTableColumn<RepaymentScheduleItem>[] => {
    const baseColumns: AppTableColumn<RepaymentScheduleItem>[] = [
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
    ];

    const amountColumns: AppTableColumn<RepaymentScheduleItem>[] = isFarmerView
      ? [
          {
            key: 'expectedAmount',
            header: 'Amount',
            render: (row) => formatInputFinancingCurrency(row.expectedAmount),
          },
        ]
      : [
          {
            key: 'expectedAmount',
            header: 'Expected Amount',
            render: (row) => formatInputFinancingCurrency(row.expectedAmount),
          },
          {
            key: 'amountPaid',
            header: 'Amount Paid',
            render: (row) => formatInputFinancingCurrency(row.amountPaid),
          },
          {
            key: 'outstandingAmount',
            header: 'Outstanding',
            render: (row) => formatInputFinancingCurrency(row.outstandingAmount),
          },
        ];

    const statusColumn: AppTableColumn<RepaymentScheduleItem> = {
      key: 'status',
      header: 'Status',
      render: (row) => {
        const statusLabel = resolveRepaymentScheduleStatusLabel(row);
        return <StatusBadge label={statusLabel} tone={getInstallmentStatusTone(statusLabel)} />;
      },
    };

    return [...baseColumns, ...amountColumns, statusColumn];
  }, [isFarmerView]);

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 p-8 text-[14px] text-[#686868]">
        <Loader2 className="h-5 w-5 animate-spin" />
        Loading repayment schedule…
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4">
        <div className="rounded-[12px] border border-[#fecaca] bg-[#fef2f2] px-4 py-3 text-[13px] text-[#b91c1c]">
          {error}
        </div>
      </div>
    );
  }

  return (
    <div className="p-4">
      <div className="overflow-x-auto">
        <AppTable<RepaymentScheduleItem>
          columns={columns}
          data={rows}
          rowKey={(row) => row.scheduleId}
          emptyMessage="No repayment schedule found."
        />
      </div>
    </div>
  );
};

export default RepaymentScheduleTab;