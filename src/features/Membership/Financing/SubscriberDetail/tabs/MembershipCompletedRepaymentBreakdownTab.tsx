import React from 'react';

import {
  formatInputFinancingCurrency,
  formatInputFinancingDate,
} from '@/features/shared/InputFinancing/utils/inputFinancingHelpers';
import type { GetSubscriptionDetailForInputFinancingResponse } from '@/services/organization/input-financing/inputfinancing.service.types';

type RepaymentBreakdownItem = NonNullable<
  GetSubscriptionDetailForInputFinancingResponse['data']['repaymentBreakdown']
>[number];

export interface MembershipCompletedRepaymentBreakdownTabProps {
  /** Installment schedule rows for completed subscriptions. */
  repaymentBreakdown: RepaymentBreakdownItem[] | null | undefined;
}

const HEADER_CELL_CLASS = 'px-4 py-3 text-left text-[12px] font-medium text-[#686868]';
const BODY_CELL_CLASS = 'px-4 py-3 text-[13px] text-[#686868]';

/**
 * Agent POV completed repayment breakdown table
 * (Installment, Due Date, Amount, Grace Period).
 */
const MembershipCompletedRepaymentBreakdownTab: React.FC<MembershipCompletedRepaymentBreakdownTabProps> = ({
  repaymentBreakdown,
}) => {
  const rows = Array.isArray(repaymentBreakdown) ? repaymentBreakdown : [];

  return (
    <div className="p-4">
      <div className="overflow-x-auto rounded-[12px] border border-[#efeff3]">
        <table className="min-w-full">
          <thead className="bg-[#fafafa]">
            <tr>
              <th className={HEADER_CELL_CLASS}>S/n</th>
              <th className={HEADER_CELL_CLASS}>Installment</th>
              <th className={HEADER_CELL_CLASS}>Due Date</th>
              <th className={HEADER_CELL_CLASS}>Amount</th>
              <th className={HEADER_CELL_CLASS}>Grace Period</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#efeff3]">
            {rows.length === 0 ? (
              <tr>
                <td className="p-6 text-center text-[13px] text-[#686868]" colSpan={5}>
                  No repayment breakdown found.
                </td>
              </tr>
            ) : (
              rows.map((row, index) => (
                <tr key={`${row.installment}-${row.dueDate}-${index}`}>
                  <td className={BODY_CELL_CLASS}>{index + 1}</td>
                  <td className={BODY_CELL_CLASS}>{row.installment}</td>
                  <td className={BODY_CELL_CLASS}>{formatInputFinancingDate(row.dueDate)}</td>
                  <td className={BODY_CELL_CLASS}>{formatInputFinancingCurrency(row.amount)}</td>
                  <td className={BODY_CELL_CLASS}>{formatInputFinancingDate(row.gracePeriod)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default MembershipCompletedRepaymentBreakdownTab;
