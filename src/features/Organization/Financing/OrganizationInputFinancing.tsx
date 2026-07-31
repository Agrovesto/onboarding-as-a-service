import { useCallback, useEffect, useMemo, useState } from 'react';

import PackageConfigurationTab from './tabs/PackageConfigurationTab';
import ProductListTab from './tabs/ProductListTab';
import SubscribersTab from './tabs/SubscribersTab';

import OverviewCard from '@/components/dashboard/OverviewCard';
import {
  Active_Loans_Icon,
  Outstanding_Balance_Icon,
  Recovery_Rate_Icon,
  Total_Agent_Equity_Paid_Icon,
  Total_Loan_Issued_Icon,
  Total_Loan_Repaid_Icon,
} from '@/components/iconSvgs';
import InputFinancingTabBar from '@/features/shared/InputFinancing/components/InputFinancingTabBar';
import { InputFinancingProvider } from '@/features/shared/InputFinancing/config/InputFinancingContext';
import { type InputFinancingMainTab } from '@/features/shared/InputFinancing/data/inputFinancingMockData';
import {
  formatInputFinancingCurrency,
  formatInputFinancingNumber,
  formatRecoveryRate,
} from '@/features/shared/InputFinancing/utils/inputFinancingHelpers';
import { useAppSelector } from '@/hooks';
import { getInputFinancingDashboard } from '@/services/organization/input-financing/inputfinancing.service';
import type { GetInputFinancingDashboardResponse } from '@/services/organization/input-financing/inputfinancing.service.types';
import { selectActiveOrganizationCode } from '@/states/slices/authReducer';
import { selectBusinessCode } from '@/states/slices/businessReducer';

const MAIN_TABS: { id: InputFinancingMainTab; label: string }[] = [
  { id: 'package-configuration', label: 'Package Configuration' },
  { id: 'subscribers', label: 'Subscribers' },
  { id: 'product-list', label: 'Product List' },
];

const OVERVIEW_ICONS = [
  <Total_Loan_Issued_Icon key="total-financed" />,
  <Total_Loan_Repaid_Icon key="amount-collected" />,
  <Total_Agent_Equity_Paid_Icon key="commitment-collected" />,
  <Outstanding_Balance_Icon key="outstanding-balance" />,
  <Recovery_Rate_Icon key="recovery-rate" />,
  <Active_Loans_Icon key="active-packages" />,
];

/**
 * Input Financing Control Center — overview cards and tabbed module views.
 */
const OrganizationInputFinancingContent: React.FC = () => {
  const businessCode = useAppSelector(selectBusinessCode);
  const organizationCode = useAppSelector(selectActiveOrganizationCode);
  const [activeTab, setActiveTab] = useState<InputFinancingMainTab>('package-configuration');
  const [dashboard, setDashboard] = useState<
    GetInputFinancingDashboardResponse['data'] | null
  >(null);
  const [dashboardLoading, setDashboardLoading] = useState<boolean>(false);
  const [dashboardError, setDashboardError] = useState<string | null>(null);

  const fetchDashboard = useCallback(async (): Promise<void> => {
    if (!businessCode || !organizationCode) return;
    setDashboardLoading(true);
    setDashboardError(null);
    try {
      const response = await getInputFinancingDashboard({ businessCode, organizationCode });
      if (!response.succeeded) {
        setDashboardError(response.message || 'Unable to load input financing overview.');
        setDashboard(null);
        return;
      }
      setDashboard(response.data);
    } catch (error) {
      console.error('Failed to fetch input financing dashboard', error);
      setDashboardError('Unable to load input financing overview.');
      setDashboard(null);
    } finally {
      setDashboardLoading(false);
    }
  }, [businessCode, organizationCode]);

  useEffect(() => {
    void fetchDashboard();
  }, [fetchDashboard]);

  const overviewCards = useMemo(
    () => [
      {
        title: 'Total Financed Value',
        value: formatInputFinancingCurrency(dashboard?.totalFinancedValue ?? 0),
      },
      {
        title: 'Amount Collected',
        value: formatInputFinancingCurrency(dashboard?.totalAmountRepaid ?? 0),
      },
      {
        title: 'Total Commitment Collected',
        value: formatInputFinancingCurrency(dashboard?.totalCommitted ?? 0),
      },
      {
        title: 'Outstanding Balance',
        value: formatInputFinancingCurrency(dashboard?.totalOutstandingBalance ?? 0),
      },
      {
        title: 'Recovery Rate',
        value: formatRecoveryRate(dashboard?.recoveryRate ?? 0),
      },
      {
        title: 'Active Packages',
        value: formatInputFinancingNumber(dashboard?.totalActivePackages ?? 0),
      },
    ],
    [dashboard],
  );

  const tabContent = useMemo(() => {
    switch (activeTab) {
      case 'package-configuration':
        return <PackageConfigurationTab />;
      case 'subscribers':
        return <SubscribersTab />;
      case 'product-list':
        return <ProductListTab />;
      default:
        return null;
    }
  }, [activeTab]);

  return (
    <div className="w-full ">
      <div className=" p-4 lg:p-6">
        <h1 className="text-[20px] font-semibold text-[#1e1e1e]">
          Input Financing Control Center
        </h1>
        <p className="mt-2 text-[14px] text-[#686868]">
          Configure financing packages, approve subscribers, release inputs, and monitor repayment
          performance across all agents and memberships.
        </p>
      </div>

      <div className=" grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3 p-4 lg:p-6">
        {overviewCards.map((stat, index) => (
          <OverviewCard
            key={stat.title}
            title={stat.title}
            value={stat.value}
            icon={OVERVIEW_ICONS[index]}
            error={dashboardError}
            loading={dashboardLoading}
          />
        ))}
      </div>

      <div className=" bg-white">
        <div className="pt-4">
          <InputFinancingTabBar
            items={MAIN_TABS}
            activeTab={activeTab}
            onTabChange={setActiveTab}
            variant="primary"
          />
        </div>
        {tabContent}
      </div>
    </div>
  );
};

const OrganizationInputFinancing: React.FC = () => (
  <InputFinancingProvider pov="organization">
    <OrganizationInputFinancingContent />
  </InputFinancingProvider>
);

export default OrganizationInputFinancing;
