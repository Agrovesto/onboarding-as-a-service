import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { Farms_Icon, People_Icon, Total_Farmers_Icon, Total_Farmsize_Icon } from '@/assets/images';
import FarmersOverviewChart from '@/components/dashboard/FarmersOverviewChart';
import FarmMappingChart from '@/components/dashboard/FarmMappingChart';
import StatCard from '@/components/dashboard/StatCard';
import WelcomeSection from '@/components/dashboard/WelcomeSection';
import AddFarmerDrawer from '@/components/farmer/AddFarmerDrawer';
import { useAppSelector } from '@/hooks';
import { getMembershipDashboard } from '@/services/membership';
import { MembershipDashboardData } from '@/services/membership/type';
import { selectUser } from '@/states/slices/authReducer';
import { selectBusinessCode } from '@/states/slices/businessReducer';
import { getApiErrorMessage } from '@/utils/getApiErrorMessage';

const MembershipDashboard = () => {
  const navigate = useNavigate();
  const businessCode = useAppSelector(selectBusinessCode);
  const user = useAppSelector(selectUser);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [dashboardData, setDashboardData] = useState<MembershipDashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const fetchDashboard = useCallback(async () => {
    if (!businessCode || !user?.id) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setFetchError(null);
    try {
      const response = await getMembershipDashboard({ businessCode, userId: user.id });
      if (response.succeeded === false) {
        setDashboardData(null);
        const backendMessage =
          typeof response.message === 'string' ? response.message.trim() : '';
        setFetchError(
          backendMessage ||
            'Unable to load dashboard. Please check your connection and try again.',
        );
        return;
      }
      setDashboardData(response.data ?? null);
    } catch (error) {
      console.error('Error fetching membership dashboard:', error);
      setFetchError(
        getApiErrorMessage(
          error,
          'Unable to load dashboard. Please check your connection and try again.',
        ),
      );
      setDashboardData(null);
    } finally {
      setIsLoading(false);
    }
  }, [businessCode, user?.id]);

  useEffect(() => {
    void fetchDashboard();
  }, [fetchDashboard]);

  const summary = dashboardData?.summary ?? null;
  const mappingProgress = dashboardData?.mappingProgress ?? null;

  const totalFarmers = summary?.totalFarmers ?? 0;
  const totalAgents = summary?.totalAgents ?? 0;
  const totalFarms = summary?.totalFarms ?? 0;
  const farmsMapped = summary?.farmsMapped ?? 0;
  const completedFarms = mappingProgress?.completed ?? farmsMapped ?? 0;
  const inProgressFarms = mappingProgress?.inProgress ?? 0;
  const notStartedFarms = mappingProgress?.notStarted ?? 0;
  const totalFarmSizeNum = summary?.totalFarmSize ?? 0;
  const totalFarmSize = `${totalFarmSizeNum.toLocaleString()} hectares`;
  const canAddFarmer = dashboardData?.canAddFarmer ?? true;

  const rawName = user?.name ?? '';
  const displayName = rawName ? rawName.split(' ')[0] : '';

  if (isLoading && !dashboardData) {
    return (
      <div className="w-full mx-auto p-4 lg:p-0 mb-[80px] lg:mb-0 flex items-center justify-center min-h-[200px]">
        <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-[#059669]" />
      </div>
    );
  }

  if (fetchError) {
    return (
      <div className="w-full mx-auto p-4 lg:p-0 mb-[80px] lg:mb-0">
        <WelcomeSection
          userName={displayName}
          subtitle="Here is a summary of what is happening in your membership."
          actionButtonText="Add Farmers"
          onActionClick={() => setIsDrawerOpen(true)}
          greeting="Hello"
        />
        <AddFarmerDrawer
          isOpen={isDrawerOpen}
          onClose={() => {
            setIsDrawerOpen(false);
            void fetchDashboard();
          }}
          membershipId={user?.id}
        />
        <div className="p-4 m-4 mt-6 bg-[#fef2f2] border border-[#fecaca] rounded-[12px] text-[#991b1b] text-[14px]">
          {fetchError}
          <button
            type="button"
            onClick={() => void fetchDashboard()}
            className="block mt-2 text-[#059669] font-medium hover:underline"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full mx-auto p-4 lg:p-0 mb-[80px] lg:mb-0">
      <WelcomeSection
        userName={displayName}
        subtitle="Here is a summary of what is happening in your membership."
        actionButtonText="Add Farmers"
        onActionClick={canAddFarmer ? () => setIsDrawerOpen(true) : undefined}
      />

      <AddFarmerDrawer
        isOpen={isDrawerOpen}
        onClose={() => {
          setIsDrawerOpen(false);
          void fetchDashboard();
        }}
        membershipId={user?.id}
      />

      <div className="p-4 flex flex-col lg:flex-row gap-[7.33px] mb-6 justify-center lg:justify-start">
        <StatCard
          title="Total Agents"
          value={totalAgents}
          icon={<img src={People_Icon} alt="Total Agents" className="" />}
          onSeeMore={() => navigate('/membership/agents')}
        />
        <StatCard
          title="Total Farmers"
          value={totalFarmers}
          icon={<img src={Total_Farmers_Icon} alt="Total Farmers" className="" />}
          onSeeMore={() => navigate('/membership/farmers')}
        />
        <StatCard
          title="Total Farms"
          value={totalFarms}
          icon={<img src={Farms_Icon} alt="Total Farms" className="" />}
          onSeeMore={() => navigate('/membership/farmers', { state: { activeTab: 'Farms' } })}
        />
        <StatCard
          title="Total Farm Size"
          value={totalFarmSize}
          icon={<img src={Total_Farmsize_Icon} alt="Total Farm Size" className="" />}
          onSeeMore={() => navigate('/membership/farmers')}
        />
      </div>

      <div className="p-4 mb-6">
        <h2 className="text-[#1e1e1e] text-[13px] font-medium mb-4">Linked Farmers</h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <FarmMappingChart
            totalFarms={totalFarms}
            mappedFarms={completedFarms}
            unmappedFarms={notStartedFarms + inProgressFarms}
            percentageChange={0}
            onContinueMapping={() => navigate('/membership/farmers')}
          />
          <FarmersOverviewChart
            totalFarmers={totalFarmers}
            linkedToCooperatives={totalFarmers}
            notLinkedToCooperatives={0}
            onViewFarmers={() => navigate('/membership/farmers')}
          />
        </div>
      </div>

      <div className="p-4 border-t border-[#e4e4e6]">
        <h2 className="text-[#1e1e1e] text-[13px] font-medium mb-2">Recent Activities</h2>
        <p className="text-[#686868] text-[14px] mb-2">Latest updates within your membership.</p>
        <button
          type="button"
          onClick={() => navigate('/membership/activities')}
          className="text-[#059669] text-[14px] font-medium hover:underline"
        >
          See all activities →
        </button>
      </div>
    </div>
  );
};

export default MembershipDashboard;
