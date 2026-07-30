import React from 'react';

import {
  formatEquityPercent,
  formatInputFinancingCurrency,
} from '@/features/shared/InputFinancing/utils/inputFinancingHelpers';
import type { GetSubscriptionDetailForInputFinancingResponse } from '@/services/organization/input-financing/inputfinancing.service.types';

type SubscriptionPackage = GetSubscriptionDetailForInputFinancingResponse['data']['package'];

export interface PendingApprovalFinancingOverviewProps {
  packageData: SubscriptionPackage;
}

const DETAIL_LABEL_CLASS = 'text-[12px] text-[#9ca3af]';
const DETAIL_VALUE_CLASS = 'text-[14px] font-medium text-[#1e1e1e]';

const PendingApprovalFinancingOverview: React.FC<PendingApprovalFinancingOverviewProps> = ({
  packageData,
}) => {
  if (packageData == null) {
    return (
      <section className='rounded-[16px] border border-[#efeff3] bg-white'>
        <div className='border-b border-[#efeff3] bg-[#fafafa] px-6 py-4'>
          <p className='text-[13px] text-[#686868]'>Financing Overview</p>
        </div>
        <div className='p-6'>
          <p className='text-[13px] text-[#686868]'>No financing overview available.</p>
        </div>
      </section>
    );
  }

  const riskCategoryTone = packageData.riskCategory?.toLowerCase() === 'low' ? 'text-[#059669]' : 'text-[#1e1e1e]';

  return (
    <section className='rounded-[16px] border border-[#efeff3] bg-white'>
      <div className='border-b border-[#efeff3] bg-[#fafafa] px-6 py-4'>
        <p className='text-[13px] text-[#686868]'>Financing Overview</p>
      </div>

      <div className='grid gap-6 p-6 sm:grid-cols-2 lg:grid-cols-3'>
        <div className='flex flex-col gap-1'>
          <p className={DETAIL_LABEL_CLASS}>Total Package Value</p>
          <p className={DETAIL_VALUE_CLASS}>{formatInputFinancingCurrency(packageData.totalValue)}</p>
        </div>
        <div className='flex flex-col gap-1'>
          <p className={DETAIL_LABEL_CLASS}>Commitment Required</p>
          <p className={DETAIL_VALUE_CLASS}>
            {formatEquityPercent(packageData.commitmentValue, packageData.totalValue)}
          </p>
        </div>
        <div className='flex flex-col gap-1'>
          <p className={DETAIL_LABEL_CLASS}>Repayment Value</p>
          <p className={DETAIL_VALUE_CLASS}>{formatInputFinancingCurrency(packageData.repaymentValue)}</p>
        </div>
        <div className='flex flex-col gap-1'>
          <p className={DETAIL_LABEL_CLASS}>Repayment Duration</p>
          <p className={DETAIL_VALUE_CLASS}>{packageData.repaymentDuration || '—'}</p>
        </div>
        <div className='flex flex-col gap-1'>
          <p className={DETAIL_LABEL_CLASS}>Repayment Model</p>
          <p className={DETAIL_VALUE_CLASS}>{packageData.repaymentModel || '—'}</p>
        </div>
        <div className='flex flex-col gap-1'>
          <p className={DETAIL_LABEL_CLASS}>Risk Category</p>
          <p className={`text-[14px] font-medium ${riskCategoryTone}`}>{packageData.riskCategory || '—'}</p>
        </div>
      </div>
    </section>
  );
};

export default PendingApprovalFinancingOverview;
