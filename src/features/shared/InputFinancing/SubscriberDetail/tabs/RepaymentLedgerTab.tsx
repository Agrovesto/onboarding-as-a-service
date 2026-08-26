import { Eye, Loader2 } from 'lucide-react';
import React from 'react';
import toast from 'react-hot-toast';

import {
  formatInputFinancingCurrency,
  formatInputFinancingDate,
} from '@/features/shared/InputFinancing/utils/inputFinancingHelpers';
import type { RepaymentLedgerItem } from '@/services/organization/input-financing/inputfinancing.service.types';

export interface RepaymentLedgerTabProps {
  /** Ledger rows returned by the repayment ledger API. */
  ledger: RepaymentLedgerItem[];
  /** Whether ledger data is loading. */
  loading?: boolean;
  /** Optional fetch error message. */
  error?: string | null;
  /** Current page number (1-based). */
  pageNumber?: number;
  /** Total pages reported by the API. */
  totalPages?: number;
  /** Called when the user changes pages. */
  onPageChange?: (page: number) => void;
}

const HEADER_CELL_CLASS = 'px-4 py-3 text-left text-[12px] font-medium text-[#686868]';
const BODY_CELL_CLASS = 'px-4 py-3 text-[13px] text-[#686868]';

/**
 * Opens a receipt when a reference is available; otherwise notifies the user.
 *
 * @param reference - Receipt or transaction reference from the ledger API.
 */
const handleViewReceipt = (reference: string | null | undefined): void => {
  const trimmed = reference?.trim() ?? '';
  if (trimmed === '') {
    toast('Receipt is not available for this entry.');
    return;
  }
  toast(`Receipt reference: ${trimmed}`);
};

/**
 * Shared repayment ledger table for input-financing subscriber detail views.
 */
const RepaymentLedgerTab: React.FC<RepaymentLedgerTabProps> = ({
  ledger,
  loading = false,
  error = null,
  pageNumber = 1,
  totalPages = 1,
  onPageChange,
}) => {
  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 p-8 text-[14px] text-[#686868]">
        <Loader2 className="h-5 w-5 animate-spin" />
        Loading repayment ledger…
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

  const showPagination = totalPages > 1 && onPageChange != null;

  return (
    <div className="p-4">
      <div className="overflow-x-auto rounded-[12px] border border-[#efeff3]">
        <table className="min-w-full">
          <thead className="bg-[#fafafa]">
            <tr>
              <th className={HEADER_CELL_CLASS}>S/n</th>
              <th className={HEADER_CELL_CLASS}>Date</th>
              <th className={HEADER_CELL_CLASS}>Type</th>
              <th className={HEADER_CELL_CLASS}>Channel</th>
              <th className={HEADER_CELL_CLASS}>Amount</th>
              <th className={HEADER_CELL_CLASS}>Balance After</th>
              <th className={HEADER_CELL_CLASS}>Receipt</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#efeff3]">
            {ledger.length === 0 ? (
              <tr>
                <td className="p-6 text-center text-[13px] text-[#686868]" colSpan={7}>
                  No repayment ledger entries found.
                </td>
              </tr>
            ) : (
              ledger.map((row, index) => (
                <tr key={`${row.date}-${row.reference}-${index}`}>
                  <td className={BODY_CELL_CLASS}>{index + 1}</td>
                  <td className={BODY_CELL_CLASS}>{formatInputFinancingDate(row.date)}</td>
                  <td className={BODY_CELL_CLASS}>{row.type || '—'}</td>
                  <td className={BODY_CELL_CLASS}>{row.channel || '—'}</td>
                  <td className={BODY_CELL_CLASS}>{formatInputFinancingCurrency(row.amount)}</td>
                  <td className={BODY_CELL_CLASS}>
                    {formatInputFinancingCurrency(row.balanceAfter)}
                  </td>
                  <td className={BODY_CELL_CLASS}>
                    <button
                      type="button"
                      onClick={() => handleViewReceipt(row.reference)}
                      className="inline-flex items-center gap-2 rounded-[10px] border border-[#e4e4e6] bg-white px-3 py-1.5 text-[12px] font-medium text-[#686868] hover:bg-[#fafafa]"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      View
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {showPagination ? (
        <div className="mt-4 flex items-center justify-center gap-2">
          <button
            type="button"
            disabled={pageNumber <= 1}
            onClick={() => onPageChange(pageNumber - 1)}
            className="rounded-[10px] border border-[#e4e4e6] px-3 py-1.5 text-[13px] text-[#686868] disabled:opacity-50"
          >
            Prev
          </button>
          <span className="text-[13px] text-[#686868]">
            Page {pageNumber} of {totalPages}
          </span>
          <button
            type="button"
            disabled={pageNumber >= totalPages}
            onClick={() => onPageChange(pageNumber + 1)}
            className="rounded-[10px] border border-[#e4e4e6] px-3 py-1.5 text-[13px] text-[#686868] disabled:opacity-50"
          >
            Next
          </button>
        </div>
      ) : null}
    </div>
  );
};

export default RepaymentLedgerTab;
