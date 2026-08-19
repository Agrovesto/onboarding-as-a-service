import React, { useEffect, useMemo, useState } from 'react';

import type { SubscriberDetailTabId } from '../config/organizationSubscriberDetailConfig';
import { buildSubscriberDetailTabItems } from '../config/organizationSubscriberDetailConfig';
import type { SubscriptionDetailData } from '../types/subscriberDetailTypes';

import InputFinancingTabBar from '@/features/shared/InputFinancing/components/InputFinancingTabBar';
import FinancingSnapshotTab from '@/features/shared/InputFinancing/SubscriberDetail/tabs/FinancingSnapshotTab';
import RepaymentHistoryTab from '@/features/shared/InputFinancing/SubscriberDetail/tabs/RepaymentHistoryTab';

export interface SubscriberDetailTabbedSectionProps {
  detail: SubscriptionDetailData;
  tabIds: SubscriberDetailTabId[];
}

/**
 * Tabbed financing snapshot and repayment history section for organization subscriber detail.
 */
const SubscriberDetailTabbedSection: React.FC<SubscriberDetailTabbedSectionProps> = ({
  detail,
  tabIds,
}) => {
  const detailTabs = useMemo(() => buildSubscriberDetailTabItems(tabIds), [tabIds]);
  const [activeTab, setActiveTab] = useState<SubscriberDetailTabId>(
    tabIds[0] ?? 'financing-snapshot',
  );

  useEffect(() => {
    setActiveTab(tabIds[0] ?? 'financing-snapshot');
  }, [tabIds]);

  const tabContent = useMemo(() => {
    switch (activeTab) {
      case 'financing-snapshot':
        return <FinancingSnapshotTab snapshot={detail.financingSnapshot} />;
      case 'repayment-history':
        return <RepaymentHistoryTab repaymentHistory={detail.repaymentHistory} />;
      default:
        return null;
    }
  }, [activeTab, detail]);

  if (detailTabs.length === 0) {
    return null;
  }

  return (
    <section className=" border-[#efeff3] bg-white">
      <div className=" pt-4">
        <InputFinancingTabBar
          items={detailTabs}
          activeTab={activeTab}
          onTabChange={setActiveTab}
          variant="secondary"
        />
      </div>
      {tabContent}
    </section>
  );
};

export default SubscriberDetailTabbedSection;
