import { Plus } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';

import OverviewCard from '@/components/dashboard/OverviewCard';
import {
  Active_Farmers_Icon,
  Total_Agent_Equity_Paid_Icon,
  Total_Agent_Subscribers_Icon,
  Total_Loan_Repaid_Icon,
  Total_Membership_Input_Disbursed_Icon,
} from '@/components/iconSvgs';
import { InputFinancingProvider } from '@/features/Organization/Financing/config/InputFinancingContext';
import SubscribersTab from '@/features/Organization/Financing/tabs/SubscribersTab';
import { formatInputFinancingNumber } from '@/features/Organization/Financing/utils/inputFinancingHelpers';
import {
  fetchInputFinancingOverviewCounts,
  type InputFinancingOverviewCounts,
} from '@/features/Organization/Financing/utils/inputFinancingOverview';
import { useAppSelector } from '@/hooks';
import { selectBusinessCode } from '@/states/slices/businessReducer';

const AGENT_OVERVIEW_ICONS = [
  <Total_Agent_Subscribers_Icon key="total-subscribers" />,
  <Total_Loan_Repaid_Icon key="pending-approval" />,
  <Total_Agent_Equity_Paid_Icon key="pending-commitment" />,
  <Total_Membership_Input_Disbursed_Icon key="inputs-released" />,
  <Active_Farmers_Icon key="active-subscribers" />,
];

const AgentInputFinancingContent: React.FC = () => {
  const businessCode = useAppSelector(selectBusinessCode);
  const [overviewCounts, setOverviewCounts] = useState<InputFinancingOverviewCounts | null>(null);
  const [overviewLoading, setOverviewLoading] = useState<boolean>(false);
  const [overviewError, setOverviewError] = useState<string | null>(null);
  const [isAddSubscriberOpen, setIsAddSubscriberOpen] = useState<boolean>(false);

  const fetchOverviewCounts = useCallback(async (): Promise<void> => {
    if (!businessCode) return;
    setOverviewLoading(true);
    setOverviewError(null);
    try {
      const counts = await fetchInputFinancingOverviewCounts(businessCode);
      setOverviewCounts(counts);
    } catch (error) {
      console.error('Failed to fetch input financing overview counts', error);
      setOverviewError('Unable to load input financing overview.');
      setOverviewCounts(null);
    } finally {
      setOverviewLoading(false);
    }
  }, [businessCode]);

  useEffect(() => {
    void fetchOverviewCounts();
  }, [fetchOverviewCounts]);

  const overviewCards = useMemo(
    () => [
      {
        title: 'Total Subscribers',
        value: formatInputFinancingNumber(overviewCounts?.totalSubscribers ?? 0),
      },
      {
        title: 'Pending Approval',
        value: formatInputFinancingNumber(overviewCounts?.pendingApproval ?? 0),
      },
      {
        title: 'Pending Commitment',
        value: formatInputFinancingNumber(overviewCounts?.pendingCommitment ?? 0),
      },
      {
        title: 'Inputs Released',
        value: formatInputFinancingNumber(overviewCounts?.inputsReleased ?? 0),
      },
      {
        title: 'Active Subscribers',
        value: formatInputFinancingNumber(overviewCounts?.activeSubscribers ?? 0),
      },
    ],
    [overviewCounts],
  );

  return (
    <div className="w-full p-4 lg:p-6">
      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h1 className="text-[20px] font-semibold text-[#1e1e1e]">Input Financing</h1>
          <p className="mt-2 max-w-[640px] text-[14px] text-[#686868]">
            Manage your subscribers, track commitments, and release inputs all from one central
            dashboard
          </p>
        </div>
        <button
          type="button"
          onClick={() => setIsAddSubscriberOpen(true)}
          className="inline-flex shrink-0 items-center gap-2 self-start rounded-[14px] border border-[#059669] bg-[#059669] px-4 py-2 text-[14px] text-white shadow-[0px_1px_2px_0px_rgba(12,156,111,0.48)] hover:bg-[#047857]"
        >
          <Plus className="h-4 w-4" />
          Add Subscribers
        </button>
      </div>

      <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-5">
        {overviewCards.map((stat, index) => (
          <OverviewCard
            key={stat.title}
            title={stat.title}
            value={stat.value}
            icon={AGENT_OVERVIEW_ICONS[index]}
            error={overviewError}
            loading={overviewLoading}
          />
        ))}
      </div>

      <div className="rounded-[16px] border border-[#e4e4e6] bg-white">
        <SubscribersTab
          addSubscriberOpen={isAddSubscriberOpen}
          onAddSubscriberOpenChange={setIsAddSubscriberOpen}
          showRowAddButton={false}
        />
      </div>
    </div>
  );
};

/**
 * Agent POV Input Financing dashboard with derived overview counts and subscribers table.
 */
const AgentInputFinancing: React.FC = () => (
  <InputFinancingProvider pov="agent">
    <AgentInputFinancingContent />
  </InputFinancingProvider>
);

export default AgentInputFinancing;
