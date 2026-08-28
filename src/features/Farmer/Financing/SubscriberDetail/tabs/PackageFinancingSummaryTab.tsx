import React from 'react';

import {
  formatEquityPercent,
  formatInputFinancingCurrency,
} from '@/features/shared/InputFinancing/utils/inputFinancingHelpers';
import type { GetSubscriptionDetailForInputFinancingResponse } from '@/services/organization/input-financing/inputfinancing.service.types';

type PackageDetail = GetSubscriptionDetailForInputFinancingResponse['data']['package'];

/** Commitment-paid payment fields shown in the 9-field agent summary layout. */
export interface CommitmentPaidSummaryDetails {
  amountPaid: number;
  outstandingBalance: number;
  subscriptionType: string;
}

export interface PackageFinancingSummaryTabProps {
  /** Package economics from the subscription detail API. */
  package: PackageDetail;
  /** When provided, renders Amount Paid, Outstanding Balance, and Subscription Type. */
  commitmentDetails?: CommitmentPaidSummaryDetails;
}

interface SummaryFieldProps {
  label: string;
  value: string;
}

/**
 * Single label/value pair for the financing summary grid.
 */
const SummaryField: React.FC<SummaryFieldProps> = ({ label, value }) => (
  <div className="flex flex-col gap-1">
    <p className="text-[12px] text-[#9ca3af]">{label}</p>
    <p className="text-[14px] font-medium text-[#1e1e1e]">{value}</p>
  </div>
);

/**
 * Agent POV financing summary tab showing package economics.
 * Renders 6 fields by default; 9 fields when commitmentDetails is provided (commitment-paid).
 */
const PackageFinancingSummaryTab: React.FC<PackageFinancingSummaryTabProps> = ({
  package: pkg,
  commitmentDetails,
}) => {
  if (pkg == null) {
    return (
      <div className="p-4">
        <p className="text-[13px] text-[#686868]">No package financing summary available.</p>
      </div>
    );
  }

  return (
    <div className="p-4">
      <div className="overflow-hidden rounded-[12px] border border-[#efeff3]">
        <div className="border-b border-[#efeff3] bg-[#fafafa] px-4 py-3">
          <p className="text-[13px] text-[#989898]">
            This section clearly defines the economics of the package
          </p>
        </div>
        <div className="grid gap-6 p-4 sm:grid-cols-2 lg:grid-cols-5">
          <SummaryField
            label="Total Package Value"
            value={formatInputFinancingCurrency(pkg.totalValue)}
          />
          <SummaryField
            label="Commitment (Equity)"
            value={formatEquityPercent(pkg.commitmentValue, (pkg.commitmentValue/pkg.totalValue)*100)}//TODO: change this to commitmentPercentage
          />
          {commitmentDetails != null ? (
            <>
              <SummaryField
                label="Amount Paid"
                value={formatInputFinancingCurrency(commitmentDetails.amountPaid)}
              />
              <SummaryField
                label="Outstanding Balance"
                value={formatInputFinancingCurrency(commitmentDetails.outstandingBalance)}
              />
            </>
          ) : null}
          <SummaryField
            label="Repayment Value"
            value={formatInputFinancingCurrency(pkg.repaymentValue)}
          />
          <SummaryField label="Repayment Duration" value={pkg.repaymentDuration || '—'} />
          <SummaryField label="Repayment Model" value={pkg.repaymentModel || '—'} />
          <SummaryField label="Risk Category" value={pkg.riskCategory || '—'} />
          {commitmentDetails != null ? (
            <SummaryField
              label="Subscription Type"
              value={commitmentDetails.subscriptionType || '—'}
            />
          ) : null}
        </div>
      </div>
    </div>
  );
};

export default PackageFinancingSummaryTab;
