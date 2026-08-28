import { Eye } from 'lucide-react';
import React from 'react';
import toast from 'react-hot-toast';

import {
  formatInputFinancingCurrency,
  formatInputFinancingDate,
} from '@/features/shared/InputFinancing/utils/inputFinancingHelpers';
import type { GetSubscriptionDetailForInputFinancingResponse } from '@/services/organization/input-financing/inputfinancing.service.types';

type LedgerHistoryItem = NonNullable<
  GetSubscriptionDetailForInputFinancingResponse['data']['ledgerHistory']
>[number];

type RepaymentHistoryItem =
  GetSubscriptionDetailForInputFinancingResponse['data']['repaymentHistory'][number];

export interface MembershipCompletedLedgerHistoryTabProps {
  /** Preferred ledger rows when the API provides them. */
  ledgerHistory: LedgerHistoryItem[] | null | undefined;
  /** Fallback rows mapped from repayment history. */
  repaymentHistory: RepaymentHistoryItem[];
}

const HEADER_CELL_CLASS = 'px-4 py-3 text-left text-[12px] font-medium text-[#686868]';
const BODY_CELL_CLASS = 'px-4 py-3 text-[13px] text-[#686868]';

interface NormalizedLedgerRow {
  date: string;
  type: string;
  channel: string;
  amount: number;
  balanceAfter: number | null;
  receiptUrl: string | null;
}

/**
 * Opens a receipt URL when available; otherwise notifies that receipt is unavailable.
 *
 * @param receiptUrl - Optional receipt document URL.
 */
const handleViewReceipt = (receiptUrl: string | null): void => {
  if (receiptUrl == null || receiptUrl.trim() === '') {
    toast('Receipt is not available for this entry.');
    return;
  }
  window.open(receiptUrl, '_blank', 'noopener,noreferrer');
};

/**
 * Agent POV completed full ledger history table with receipt view action.
 */
const MembershipCompletedLedgerHistoryTab: React.FC<MembershipCompletedLedgerHistoryTabProps> = ({
  ledgerHistory,
  repaymentHistory,
}) => {
  const rows: NormalizedLedgerRow[] = Array.isArray(ledgerHistory) && ledgerHistory.length > 0
    ? ledgerHistory.map((row) => ({
        date: row.date,
        type: row.type,
        channel: row.channel,
        amount: row.amount,
        balanceAfter: row.balanceAfter,
        receiptUrl: row.receiptUrl ?? null,
      }))
    : repaymentHistory.map((row) => ({
        date: row.paymentDate,
        type: '—',
        channel: row.paymentMethod || '—',
        amount: row.amountPaid,
        balanceAfter: null,
        receiptUrl: null,
      }));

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
            {rows.length === 0 ? (
              <tr>
                <td className="p-6 text-center text-[13px] text-[#686868]" colSpan={7}>
                  No ledger history found.
                </td>
              </tr>
            ) : (
              rows.map((row, index) => (
                <tr key={`${row.date}-${row.type}-${row.channel}-${row.amount}-${index}`}>
                  <td className={BODY_CELL_CLASS}>{index + 1}</td>
                  <td className={BODY_CELL_CLASS}>{formatInputFinancingDate(row.date)}</td>
                  <td className={BODY_CELL_CLASS}>{row.type || '—'}</td>
                  <td className={BODY_CELL_CLASS}>{row.channel || '—'}</td>
                  <td className={BODY_CELL_CLASS}>{formatInputFinancingCurrency(row.amount)}</td>
                  <td className={BODY_CELL_CLASS}>
                    {row.balanceAfter == null
                      ? '—'
                      : formatInputFinancingCurrency(row.balanceAfter)}
                  </td>
                  <td className={BODY_CELL_CLASS}>
                    <button
                      type="button"
                      onClick={() => handleViewReceipt(row.receiptUrl)}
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
    </div>
  );
};

export default MembershipCompletedLedgerHistoryTab;
