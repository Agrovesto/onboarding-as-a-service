import { useCallback, useEffect, useMemo, useState } from 'react';

import MembershipSubscribersTab from './tabs/FarmerSubscribersTab';

import OverviewCard from '@/components/dashboard/OverviewCard';
import {
  Loading03Icon,
  MoneyLockIcon,
  PackageIcon,
  UserGroup03Icon,
  UserMultiple02Icon,
} from '@/components/iconSvgs';
import { InputFinancingProvider } from '@/features/shared/InputFinancing/config/InputFinancingContext';
import {
  formatInputFinancingNumber,
  formatInputFinancingCurrency,
  formatInputFinancingDate,
} from '@/features/shared/InputFinancing/utils/inputFinancingHelpers';
import { useAppSelector } from '@/hooks';
import { sharedApis } from '@/services/shared';
import { InputFinancingDashboardData } from '@/services/shared/type';
import { selectBusinessCode } from '@/states/slices/businessReducer';

const OVERVIEW_ICONS = [
  <div key="active-packages" className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F6EFEA]">
    <PackageIcon />
  </div>,
  <div key="pending-approval" className="flex h-8 w-8 items-center justify-center rounded-full bg-[#EAEDF6]">
    <Loading03Icon />
  </div>,
  <div key="total-outstanding" className="flex h-8 w-8 items-center justify-center rounded-full bg-[#EDF6EA]">
    <MoneyLockIcon />
  </div>,
  <div key="next-due-date" className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F5EAF6]">
    <UserGroup03Icon />
  </div>,
  <div key="total-repaid" className="flex h-8 w-8 items-center justify-center rounded-full bg-[#EAEBF6]">
    <UserMultiple02Icon />
  </div>,
];

const FarmerInputFinancingContent: React.FC = () => {
  const businessCode = useAppSelector(selectBusinessCode);
  const [overviewData, setOverviewData] = useState<InputFinancingDashboardData | null>(null);
  const [overviewLoading, setOverviewLoading] = useState<boolean>(false);
  const [overviewError, setOverviewError] = useState<string | null>(null);
  const [isAddSubscriberOpen, setIsAddSubscriberOpen] = useState<boolean>(false);

  const fetchOverviewCounts = useCallback(async (): Promise<void> => {
    if (!businessCode) return;
    setOverviewLoading(true);
    setOverviewError(null);
    try {
      const response = await sharedApis.getInputFinancingDashboard({
        businessCode,
        pov: 'farmer',
      });

      if (response.succeeded && response.data) {
        setOverviewData(response.data);
      } else {
        setOverviewError(response.message || 'Unable to load input financing overview.');
        setOverviewData(null);
      }
    } catch (error) {
      console.error('Failed to fetch input financing overview counts', error);
      setOverviewError('Unable to load input financing overview.');
      setOverviewData(null);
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
        title: 'Active Packages',
        value: formatInputFinancingNumber(overviewData?.activePackages ?? 0),
      },
      {
        title: 'Pending Approval',
        value: formatInputFinancingNumber(overviewData?.pendingApproval ?? 0),
      },
      {
        title: 'Total Outstanding',
        value: formatInputFinancingCurrency(overviewData?.totalOutstanding ?? 0),
      },
      {
        title: 'Next Due Date',
        value:
          overviewData?.nextDueDate && overviewData.nextDueDate !== 'NA'
            ? formatInputFinancingDate(overviewData.nextDueDate)
            : 'N/A',
      },
      {
        title: 'Total Repaid (All Time)',
        value: formatInputFinancingCurrency(overviewData?.totalRepaid ?? 0),
      },
    ],
    [overviewData],
  );

  return (
    <div className="w-full">
      <div className="mb-0 flex flex-col gap-4 p-4 pb-0 lg:flex-row lg:items-start lg:justify-between lg:p-6 lg:pb-0">
        <div>
          <h1 className="text-[20px] font-semibold text-[#1e1e1e]">Input Financing</h1>
          <p className="mt-2 max-w-[640px] text-[14px] text-[#686868]">
            Manage your subscribers, track commitments, and release inputs all from one central
            dashboard
          </p>
        </div>
      </div>

      <div className="mb-0 grid grid-cols-1 gap-4 p-4 md:grid-cols-2 lg:p-6 xl:grid-cols-5">
        {overviewCards.map((stat, index) => (
          <OverviewCard
            key={stat.title}
            title={stat.title}
            value={stat.value}
            icon={OVERVIEW_ICONS[index]}
            error={overviewError}
            loading={overviewLoading}
          />
        ))}
      </div>

      <MembershipSubscribersTab
        addSubscriberOpen={isAddSubscriberOpen}
        onAddSubscriberOpenChange={setIsAddSubscriberOpen}
        showRowAddButton={false}
      />
    </div>
  );
};

/**
 * Farmer POV Input Financing dashboard with derived overview counts and subscribers table.
 */
const FarmerInputFinancing: React.FC = () => (
  <InputFinancingProvider pov="farmer">
    <FarmerInputFinancingContent />
  </InputFinancingProvider>
);

export default FarmerInputFinancing;