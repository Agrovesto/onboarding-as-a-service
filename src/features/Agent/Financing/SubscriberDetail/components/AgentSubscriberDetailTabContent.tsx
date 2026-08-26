import React from 'react';

import AgentCompletedFinancingSummary from '@/features/Agent/Financing/SubscriberDetail/tabs/AgentCompletedFinancingSummary';
import AgentCompletedLedgerHistoryTab from '@/features/Agent/Financing/SubscriberDetail/tabs/AgentCompletedLedgerHistoryTab';
import AgentCompletedRepaymentBreakdownTab from '@/features/Agent/Financing/SubscriberDetail/tabs/AgentCompletedRepaymentBreakdownTab';
import AgentPendingDisbursementFinancingSummary from '@/features/Agent/Financing/SubscriberDetail/tabs/AgentPendingDisbursementFinancingSummary';
import PackageFinancingSummaryTab from '@/features/Agent/Financing/SubscriberDetail/tabs/PackageFinancingSummaryTab';
import PackageInputsBreakdownTab from '@/features/Agent/Financing/SubscriberDetail/tabs/PackageInputsBreakdownTab';
import FinancingSnapshotTab from '@/features/shared/InputFinancing/SubscriberDetail/tabs/FinancingSnapshotTab';
import RepaymentHistoryTab from '@/features/shared/InputFinancing/SubscriberDetail/tabs/RepaymentHistoryTab';
import RepaymentLedgerTab from '@/features/shared/InputFinancing/SubscriberDetail/tabs/RepaymentLedgerTab';
import RepaymentScheduleTab from '@/features/shared/InputFinancing/SubscriberDetail/tabs/RepaymentScheduleTab';
import SubscriptionDocumentsTab from '@/features/shared/InputFinancing/SubscriberDetail/tabs/SubscriptionDocumentsTab';
import type { RepaymentLedgerItem } from '@/services/organization/input-financing/inputfinancing.service.types';
import type { RepaymentScheduleItem } from '@/services/organization/input-financing/inputfinancing.service.types';
import type { GetSubscriptionDetailForInputFinancingResponse } from '@/services/organization/input-financing/inputfinancing.service.types';

export type AgentSubscriberDetailTabId =
  | 'financing-snapshot'
  | 'repayment-history'
  | 'payment-history'
  | 'financing-summary'
  | 'package-inputs'
  | 'repayment-breakdown'
  | 'full-ledger-history'
  | 'repayment-schedule'
  | 'repayment-ledger'
  | 'documents';

export interface AgentSubscriberDetailTabContentProps {
  activeTab: AgentSubscriberDetailTabId;
  detail: GetSubscriptionDetailForInputFinancingResponse['data'];
  businessCode: string;
  organizationCode: string;
  subscriptionId: number;
  documentsRefreshKey: number;
  isAgentCommitmentPaid: boolean;
  isAgentCompleted: boolean;
  isAgentPendingDisbursement: boolean;
  repaymentSchedule: RepaymentScheduleItem[];
  repaymentScheduleLoading: boolean;
  repaymentScheduleError: string | null;
  repaymentLedger: RepaymentLedgerItem[];
  repaymentLedgerLoading: boolean;
  repaymentLedgerError: string | null;
  repaymentLedgerPage: number;
  repaymentLedgerTotalPages: number;
  onRepaymentLedgerPageChange: (page: number) => void;
}

/**
 * Renders the active tab panel for the agent input-financing subscriber detail page.
 */
const AgentSubscriberDetailTabContent: React.FC<AgentSubscriberDetailTabContentProps> = ({
  activeTab,
  detail,
  businessCode,
  organizationCode,
  subscriptionId,
  documentsRefreshKey,
  isAgentCommitmentPaid,
  isAgentCompleted,
  isAgentPendingDisbursement,
  repaymentSchedule,
  repaymentScheduleLoading,
  repaymentScheduleError,
  repaymentLedger,
  repaymentLedgerLoading,
  repaymentLedgerError,
  repaymentLedgerPage,
  repaymentLedgerTotalPages,
  onRepaymentLedgerPageChange,
}) => {
  switch (activeTab) {
    case 'financing-summary':
      if (isAgentCompleted) {
        return (
          <AgentCompletedFinancingSummary
            snapshot={detail.financingSnapshot}
            packageData={detail.package}
          />
        );
      }
      if (isAgentPendingDisbursement) {
        return (
          <AgentPendingDisbursementFinancingSummary
            snapshot={detail.financingSnapshot}
            packageData={detail.package}
          />
        );
      }
      return (
        <PackageFinancingSummaryTab
          package={detail.package}
          commitmentDetails={
            isAgentCommitmentPaid
              ? {
                amountPaid: detail.financingSnapshot.commitmentPaid,
                outstandingBalance: detail.financingSnapshot.commitmentOutstandingBalance,
                subscriptionType: detail.subscriber.type,
              }
              : undefined
          }
        />
      );
    case 'package-inputs':
      return <PackageInputsBreakdownTab inputBreakdown={detail.inputBreakdown} />;
    case 'repayment-breakdown':
      return (
        <AgentCompletedRepaymentBreakdownTab
          repaymentBreakdown={detail.repaymentBreakdown}
        />
      );
    case 'full-ledger-history':
      return (
        <AgentCompletedLedgerHistoryTab
          ledgerHistory={detail.ledgerHistory}
          repaymentHistory={detail.repaymentHistory}
        />
      );
    case 'financing-snapshot':
      return <FinancingSnapshotTab snapshot={detail.financingSnapshot} />;
    case 'repayment-history':
      return <RepaymentHistoryTab repaymentHistory={detail.repaymentHistory} />;
    case 'payment-history':
      return (
        <RepaymentHistoryTab
          repaymentHistory={detail.commitmentPaymentHistory}
          emptyMessage="No payment history found."
        />
      );
    case 'documents':
      return (
        <SubscriptionDocumentsTab
          key={documentsRefreshKey}
          businessCode={businessCode}
          organizationCode={organizationCode}
          subscriptionId={subscriptionId}
        />
      );
    case 'repayment-schedule':
      return (
        <RepaymentScheduleTab
          schedule={repaymentSchedule}
          loading={repaymentScheduleLoading}
          error={repaymentScheduleError}
        />
      );
    case 'repayment-ledger':
      return (
        <RepaymentLedgerTab
          ledger={repaymentLedger}
          loading={repaymentLedgerLoading}
          error={repaymentLedgerError}
          pageNumber={repaymentLedgerPage}
          totalPages={repaymentLedgerTotalPages}
          onPageChange={onRepaymentLedgerPageChange}
        />
      );
    default:
      return null;
  }
};

export default AgentSubscriberDetailTabContent;
