import React from 'react';

import { formatInputFinancingCurrency } from '@/features/shared/InputFinancing/utils/inputFinancingHelpers';
import type { GetSubscriptionDetailForInputFinancingResponse } from '@/services/organization/input-financing/inputfinancing.service.types';

type SubscriptionPackage = GetSubscriptionDetailForInputFinancingResponse['data']['package'];
type SubscriberDetail = GetSubscriptionDetailForInputFinancingResponse['data']['subscriber'];

export interface MembershipRejectedApplicationSummaryProps {
  packageData: SubscriptionPackage;
  subscriber: SubscriberDetail;
  packageName: string;
}

const DETAIL_LABEL_CLASS = 'text-[12px] text-[#b9b9b9]';
const DETAIL_VALUE_CLASS = 'text-[14px] font-medium text-[#1e1e1e]';

/**
 * Read-only application summary for agent POV rejected subscriber detail.
 * Matches Figma: Agent - Input & Financing - Rejected - Details.
 */
const MembershipRejectedApplicationSummary: React.FC<MembershipRejectedApplicationSummaryProps> = ({
  packageData,
  subscriber,
  packageName,
}) => {
  const resolvedPackageName = packageData?.packageName ?? packageName ?? '—';

  return (
    <section className="overflow-hidden rounded-[16px] border border-[#efeff3] bg-white shadow-[0px_1px_2px_0px_rgba(229,229,229,0.38)]">
      <div className="border-b border-[#efeff3] bg-[#fafafa] px-6 py-4">
        <p className="text-[13px] text-[#686868]">Application Summary</p>
      </div>

      <div className="grid gap-6 p-6 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex flex-col gap-1">
          <p className={DETAIL_LABEL_CLASS}>Package</p>
          <p className={DETAIL_VALUE_CLASS}>{resolvedPackageName}</p>
        </div>
        <div className="flex flex-col gap-1">
          <p className={DETAIL_LABEL_CLASS}>Requested Value</p>
          <p className={DETAIL_VALUE_CLASS}>
            {packageData != null ? formatInputFinancingCurrency(packageData.totalValue) : '—'}
          </p>
        </div>
        <div className="flex flex-col gap-1">
          <p className={DETAIL_LABEL_CLASS}>Equity Required</p>
          <p className={DETAIL_VALUE_CLASS}>
            {packageData != null ? formatInputFinancingCurrency(packageData.commitmentValue) : '—'}
          </p>
        </div>
        <div className="flex flex-col gap-1">
          <p className={DETAIL_LABEL_CLASS}>Subscriber Type</p>
          <p className={DETAIL_VALUE_CLASS}>{subscriber.type || '—'}</p>
        </div>
      </div>
    </section>
  );
};

export default MembershipRejectedApplicationSummary;
