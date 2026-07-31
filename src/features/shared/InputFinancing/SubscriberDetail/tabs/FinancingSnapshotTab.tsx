import React from 'react';

import {
  Commitment_Paid_Icon,
  Days_Remaining_Icon,
  Financing_Outstanding_Balance_Icon,
  Total_Financed_Value_Icon,
  Total_Repaid_Icon,
} from '@/components/iconSvgs';
import { formatInputFinancingCurrency } from '@/features/shared/InputFinancing/utils/inputFinancingHelpers';
import type { GetSubscriptionDetailForInputFinancingResponse } from '@/services/organization/input-financing/inputfinancing.service.types';

type FinancingSnapshot = GetSubscriptionDetailForInputFinancingResponse['data']['financingSnapshot'];

export interface FinancingSnapshotTabProps {
  snapshot: FinancingSnapshot;
}

interface SnapshotMetricCardProps {
  label: string;
  value: string;
  icon: React.ReactNode;
}

/**
 * Single financing snapshot metric card aligned with the subscriber detail Figma layout.
 */
const SnapshotMetricCard: React.FC<SnapshotMetricCardProps> = ({ label, value, icon }) => {
  return (
    <div className="flex h-[111px] min-w-0 flex-1 overflow-hidden rounded-[11px] border border-[#efeff3] bg-white">
      <div className="flex flex-col justify-center gap-1.5 px-[13px]">
        <div className="flex flex-col gap-2">
          <div className="shrink-0">{icon}</div>
          <p className="truncate text-[13px] font-medium leading-[1.2] text-[#686868]">{label}</p>
        </div>
        <p className="text-[20px] font-semibold leading-[1.2] text-[#212121]">{value}</p>
      </div>
    </div>
  );
};

const FinancingSnapshotTab: React.FC<FinancingSnapshotTabProps> = ({ snapshot }) => {
  return (
    <div className="p-4">
      <div className="flex flex-col gap-2 lg:flex-row lg:items-stretch">
        <SnapshotMetricCard
          label="Total Financed Value"
          value={formatInputFinancingCurrency(snapshot.totalFinancedValue)}
          icon={<Total_Financed_Value_Icon />}
        />
        <SnapshotMetricCard
          label="Commitment Paid"
          value={formatInputFinancingCurrency(snapshot.commitmentPaid)}
          icon={<Commitment_Paid_Icon />}
        />
        <SnapshotMetricCard
          label="Total Repaid"
          value={formatInputFinancingCurrency(snapshot.totalRepaidAmount)}
          icon={<Total_Repaid_Icon />}
        />
        <SnapshotMetricCard
          label="Outstanding Balance"
          value={formatInputFinancingCurrency(snapshot.totalRepaymentBalance)}
          icon={<Financing_Outstanding_Balance_Icon />}
        />
        <SnapshotMetricCard
          label="Days Remaining"
          value={`${snapshot.repaymentDaysLeft} Days`}
          icon={<Days_Remaining_Icon />}
        />
      </div>
    </div>
  );
};

export default FinancingSnapshotTab;
