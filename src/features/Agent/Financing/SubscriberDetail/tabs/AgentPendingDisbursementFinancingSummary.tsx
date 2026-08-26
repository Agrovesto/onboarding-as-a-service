import React from 'react';

import { formatInputFinancingCurrency } from '@/features/shared/InputFinancing/utils/inputFinancingHelpers';
import type { GetSubscriptionDetailForInputFinancingResponse } from '@/services/organization/input-financing/inputfinancing.service.types';

type FinancingSnapshot = GetSubscriptionDetailForInputFinancingResponse['data']['financingSnapshot'];
type PackageDetail = GetSubscriptionDetailForInputFinancingResponse['data']['package'];

export interface AgentPendingDisbursementFinancingSummaryProps {
  /** Financing snapshot from the subscription detail API. */
  snapshot: FinancingSnapshot;
  /** Package economics from the subscription detail API. */
  packageData: PackageDetail;
}

const DETAIL_LABEL_CLASS = 'text-[12px] text-[#b9b9b9]';
const DETAIL_VALUE_CLASS = 'text-[14px] font-medium text-[#1e1e1e]';

/**
 * Formats a recovery rate as a whole-number percentage string.
 *
 * @param totalRepaid - Amount repaid by the subscriber.
 * @param totalRequired - Total repayment required for the package.
 * @returns Percentage label, or a dash when rate cannot be computed.
 */
const formatRecoveryRate = (totalRepaid: number, totalRequired: number): string => {
  if (totalRequired <= 0) {
    return '—';
  }
  return `${Math.round((totalRepaid / totalRequired) * 100)}%`;
};

/**
 * Agent POV pending-disbursement financing summary economics card.
 */
const AgentPendingDisbursementFinancingSummary: React.FC<
  AgentPendingDisbursementFinancingSummaryProps
> = ({ snapshot, packageData }) => {
  const totalInputValue =
    snapshot.totalFinancedValue > 0
      ? snapshot.totalFinancedValue
      : (packageData?.totalValue ?? 0);
  const totalRepayable =
    snapshot.totalRepaymentRequired > 0
      ? snapshot.totalRepaymentRequired
      : (packageData?.repaymentValue ?? 0);
  const paidSoFar = snapshot.totalRepaidAmount;
  const outstandingBalance = snapshot.totalRepaymentBalance;
  const riskCategory =
    snapshot.riskCategory?.trim() || packageData?.riskCategory?.trim() || '—';
  const recoveryRate = formatRecoveryRate(paidSoFar, totalRepayable);

  return (
    <div className="p-4">
      <div className="overflow-hidden rounded-[12px] border border-[#efeff3]">
        <div className="border-b border-[#efeff3] bg-[#fafafa] px-4 py-3">
          <p className="text-[13px] text-[#989898]">
            This section clearly defines the economics of the package
          </p>
        </div>
        <div className="grid gap-6 p-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex flex-col gap-1">
            <p className={DETAIL_LABEL_CLASS}>Total Input Value</p>
            <p className={DETAIL_VALUE_CLASS}>{formatInputFinancingCurrency(totalInputValue)}</p>
          </div>
          <div className="flex flex-col gap-1">
            <p className={DETAIL_LABEL_CLASS}>Total Repayable</p>
            <p className={DETAIL_VALUE_CLASS}>{formatInputFinancingCurrency(totalRepayable)}</p>
          </div>
          <div className="flex flex-col gap-1">
            <p className={DETAIL_LABEL_CLASS}>Paid So Far</p>
            <p className={DETAIL_VALUE_CLASS}>{formatInputFinancingCurrency(paidSoFar)}</p>
          </div>
          <div className="flex flex-col gap-1">
            <p className={DETAIL_LABEL_CLASS}>Outstanding Balance</p>
            <p className={DETAIL_VALUE_CLASS}>
              {formatInputFinancingCurrency(outstandingBalance)}
            </p>
          </div>
        </div>
        <div className="grid gap-6 border-t border-[#efeff3] p-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex flex-col gap-1">
            <p className={DETAIL_LABEL_CLASS}>Risk Category</p>
            <p className={DETAIL_VALUE_CLASS}>{riskCategory}</p>
          </div>
          <div className="flex flex-col gap-1">
            <p className={DETAIL_LABEL_CLASS}>Recovery %</p>
            <p className={DETAIL_VALUE_CLASS}>{recoveryRate}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AgentPendingDisbursementFinancingSummary;
