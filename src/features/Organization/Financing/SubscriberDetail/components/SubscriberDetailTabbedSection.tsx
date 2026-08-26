import React, { useEffect, useMemo, useState } from 'react';

import type { SubscriberDetailTabId } from '../config/organizationSubscriberDetailConfig';
import { buildSubscriberDetailTabItems } from '../config/organizationSubscriberDetailConfig';
import type { SubscriptionDetailData } from '../types/subscriberDetailTypes';

import InputFinancingTabBar from '@/features/shared/InputFinancing/components/InputFinancingTabBar';
import FinancingSnapshotTab from '@/features/shared/InputFinancing/SubscriberDetail/tabs/FinancingSnapshotTab';
import RepaymentHistoryTab from '@/features/shared/InputFinancing/SubscriberDetail/tabs/RepaymentHistoryTab';
import SubscriptionDocumentsTab from '@/features/shared/InputFinancing/SubscriberDetail/tabs/SubscriptionDocumentsTab';

export interface SubscriberDetailDocumentsContext {
  /** Organization business code used to fetch subscription documents. */
  businessCode: string;
  /** Active organization code used to fetch subscription documents. */
  organizationCode: string;
  /** Subscription whose uploaded documents should be listed. */
  subscriptionId: number;
}

export interface SubscriberDetailTabbedSectionProps {
  detail: SubscriptionDetailData;
  tabIds: SubscriberDetailTabId[];
  /** Required when `documents` is included in `tabIds`. */
  documentsContext?: SubscriberDetailDocumentsContext;
  /** Remounts the documents tab after an upload so the list reloads. */
  documentsRefreshKey?: number;
}

/**
 * Tabbed financing snapshot, repayment history, and documents section for organization subscriber detail.
 */
const SubscriberDetailTabbedSection: React.FC<SubscriberDetailTabbedSectionProps> = ({
  detail,
  tabIds,
  documentsContext,
  documentsRefreshKey,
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
      case 'documents':
        if (documentsContext == null) {
          return (
            <div className="p-4">
              <p className="text-[13px] text-[#686868]">Unable to load documents.</p>
            </div>
          );
        }
        return (
          <SubscriptionDocumentsTab
            key={documentsRefreshKey}
            businessCode={documentsContext.businessCode}
            organizationCode={documentsContext.organizationCode}
            subscriptionId={documentsContext.subscriptionId}
          />
        );
      default:
        return null;
    }
  }, [activeTab, detail, documentsContext, documentsRefreshKey]);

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
