import { REPAYMENT_BREAKDOWN_PLACEHOLDER } from '../data/repaymentBreakdownPlaceholder';

import { formatInputFinancingCurrency } from '@/features/Organization/Financing/utils/inputFinancingHelpers';

/**
 * Repayment Breakdown tab with static placeholder installment rows.
 */
const RepaymentBreakdownTab: React.FC = () => {
  return (
    <div className="p-4">
      <div className="overflow-x-auto rounded-[12px] border border-[#efeff3]">
        <table className="min-w-full">
          <thead className="bg-[#fafafa]">
            <tr>
              <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">S/n</th>
              <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">
                Installment
              </th>
              <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">
                Due Date
              </th>
              <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">Amount</th>
              <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">
                Paid Date
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#efeff3]">
            {REPAYMENT_BREAKDOWN_PLACEHOLDER.map((row, index) => (
              <tr key={row.id} className="hover:bg-[#fafafa]">
                <td className="px-4 py-3 text-[13px] text-[#686868]">{index + 1}</td>
                <td className="px-4 py-3 text-[13px] text-[#686868]">{row.installment}</td>
                <td className="px-4 py-3 text-[13px] text-[#686868]">{row.dueDate}</td>
                <td className="px-4 py-3 text-[13px] text-[#686868]">
                  {formatInputFinancingCurrency(row.amount)}
                </td>
                <td className="px-4 py-3 text-[13px] text-[#686868]">{row.paidDate}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default RepaymentBreakdownTab;
