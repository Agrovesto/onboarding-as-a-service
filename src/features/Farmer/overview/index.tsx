import { ArrowRight, ChevronRight, MapPin } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';

import { Oustanding_Input_Debt_Icon, Total_Farms_Icon, Total_Input_Received, Total_Wallet_Balance_Icon } from '@/assets/images';
import StatCard from '@/components/dashboard/StatCard';
import WelcomeSection from '@/components/dashboard/WelcomeSection';
import AddFarmDrawer from '@/components/farm/AddFarmDrawer';
import { farmerApis } from '@/services/farmer';
import type { FarmListItem } from '@/services/farmer/type';
import { selectUser } from '@/states/slices/authReducer';
import { selectBusinessCode } from '@/states/slices/businessReducer';
import { getTimeBasedGreeting } from '@/utils/functions';
import { UserType } from '@/utils/functions/Enums';



function normalizeStatus(mappingStatus: string | undefined): 'completed' | 'in_capture' | 'unmapped' {
  const s = (mappingStatus ?? '').toLowerCase();
  if (s === 'completed' || s === 'mapped') return 'completed';
  if (s === 'started' || s === 'in progress' || s === 'in capture') return 'in_capture';
  return 'unmapped';
}

function statusLabel(key: 'completed' | 'in_capture' | 'unmapped'): string {
  switch (key) {
    case 'completed': return 'Completed';
    case 'in_capture': return 'In capture';
    default: return 'Unmapped';
  }
}

function statusBadgeClass(key: 'completed' | 'in_capture' | 'unmapped'): string {
  switch (key) {
    case 'completed': return 'bg-[#E8F6ED] text-[#16A34A]';
    case 'in_capture': return 'bg-[#FEF5E7] text-[#F59E0B]';
    default: return 'bg-[#E9E9E9] text-[#686868]';
  }
}

const FarmerDashboard = () => {
  const navigate = useNavigate();
  const user = useSelector(selectUser);
  const businessCode = useSelector(selectBusinessCode);
  type DashboardMetrics = {
    totalFarms: number;
    totalWalletBalance: number;
    totalInputReceived: number;
    outstandingInputDebt: number;
    notMapped: number;
    inProgressFarms: number;
    completedFarms: number;
  };
  const [dashboardData, setDashboardData] = useState<DashboardMetrics | null>(null);
  const [farms, setFarms] = useState<FarmListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [addDrawerOpen, setAddDrawerOpen] = useState(false);

  const bizCode: string = businessCode ?? (import.meta.env.VITE_BSCD as string) ?? '';

  const fetchDashboard = useCallback(async () => {
    if (!bizCode) return;
    try {
      const response = await farmerApis.farmerDashboard({ businessCode: bizCode }) as { data?: DashboardMetrics | { data?: DashboardMetrics } };
      const inner = response.data;
      const data: DashboardMetrics | undefined =
        inner && typeof inner === 'object' && 'totalFarms' in inner
          ? inner
          : (inner as { data?: DashboardMetrics } | undefined)?.data;
      if (data) setDashboardData(data);
    } catch (error) {
      console.error('Error fetching farmer dashboard:', error);
    }
  }, [bizCode]);

  const fetchFarms = useCallback(async () => {
    if (!bizCode || !user?.id) return;
    try {
      const response = await farmerApis.getFarmerFarms({ businessCode: bizCode });
      const raw = (response as { data?: unknown }).data ?? response;

      let list: FarmListItem[] = [];
      if (Array.isArray(raw)) {
        list = raw as FarmListItem[];
      } else if (raw && Array.isArray((raw as { farms?: FarmListItem[] }).farms)) {
        list = (raw as { farms: FarmListItem[] }).farms;
      }

      setFarms(list);
    } catch (error) {

      console.error('Error fetching farmer farms:', error);
      setFarms([]);
    }
  }, [bizCode, user?.id]);

  useEffect(() => {
    setLoading(true);
    void Promise.all([fetchDashboard(), fetchFarms()]).finally(() => setLoading(false));
  }, [fetchDashboard, fetchFarms]);

  const refetchAll = useCallback(() => {
    void fetchDashboard();
    void fetchFarms();
  }, [fetchDashboard, fetchFarms]);

  const inProgressFarms = farms.filter((f) => normalizeStatus(f.mappingStatus) === 'in_capture');
  const yourFarmsPreview = farms.slice(0, 5);
  const greeting = getTimeBasedGreeting();

  return (
    <div className="w-full mx-auto p-4 lg:p-6">
      <WelcomeSection
        userName={user?.name ?? 'Farmer'}
        greeting={greeting}
        subtitle="Here's a quick overview of your farms and recent activities."
        actionButtonText="Add farms"
        onActionClick={() => setAddDrawerOpen(true)}
      />

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-[#059669]" />
        </div>
      ) : (
        <>
          {/* Quick overview – 4 metric cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <StatCard
              title="Total Farms"
              value={dashboardData?.totalFarms ?? 0}
              icon={<img src={Total_Farms_Icon} alt="" />}
              onSeeMore={() => { void navigate('/farmer/farms'); }}
            />
            <StatCard
              title="Total Wallet Balance"
              value={`₦${(dashboardData?.totalWalletBalance ?? 0).toLocaleString('en-NG')}`}
              icon={<img src={Total_Wallet_Balance_Icon} alt="" />}
              onSeeMore={() => { void navigate('/farmer/wallet'); }}
            />
            <StatCard
              title="Total Input Received"
              value={(dashboardData?.totalInputReceived ?? 0).toLocaleString('en-NG')}
              icon={<img src={Total_Input_Received} alt="" />}
              onSeeMore={() => { }}
            />
            <StatCard
              title="Outstanding Input Debt"
              value={`₦${(dashboardData?.outstandingInputDebt ?? 0).toLocaleString('en-NG')}`}
              icon={<img src={Oustanding_Input_Debt_Icon} alt="" />}
              onSeeMore={() => { }}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Continue Farm Mapping */}
            <div className="bg-white border border-[#e4e4e6] rounded-[16px] overflow-hidden">
              <div className="px-4 py-3 border-b border-[#e4e4e6] flex items-center gap-2">
                <img src={Total_Farms_Icon} alt="" />
                <h2 className="text-[#686868] text-[16px] font-normal">Continue Farm Mapping</h2>

              </div>
              <div className="p-4 divide-y divide-[#efeff3]">
                {inProgressFarms.length === 0 ? (
                  <p className="text-[#686868] text-[13px] py-4">No farms in capture. Add or map a farm to continue.</p>
                ) : (
                  inProgressFarms.slice(0, 5).map((farm, idx) => {
                    const farmId = farm.farmId ?? '';
                    return (
                      <div
                        key={farmId || idx}
                        className="flex items-center justify-between py-3 first:pt-0 last:pb-0"
                      >
                        <div>
                          <p className="text-[#1e1e1e] text-[13px] font-medium">{farm.farmName ?? 'Unnamed Farm'}</p>
                          <p className="text-[#686868] text-[13px]">Captured points: —</p>
                        </div>
                        <Link
                          to={farmId ? `/farmer/farms/${farmId}/land-measurement` : '/farmer/farms'}
                          className="text-[#686868] text-[13px] font-medium hover:text-[#059669] flex items-center gap-1"
                        >
                          Continue Capture
                          <ChevronRight className="w-4 h-4" />
                        </Link>
                      </div>
                    );
                  })
                )}
              </div>

              <div className="px-4 py-3 border-t border-[#e4e4e6] ">
                <Link
                  to="/farmer/farms"
                  className="text-[#686868] border border-[#e4e4e6] rounded-[16px] px-[16px] py-[10px] text-[13px] font-medium hover:text-[#059669] flex items-center justify-center gap-1"
                >
                  See all
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            {/* Your Farms */}
            <div className="bg-white border border-[#e4e4e6] rounded-[16px] overflow-hidden">
              <div className="px-4 py-3 border-b border-[#e4e4e6] flex items-center gap-2">
                <img src={Total_Farms_Icon} alt="" />
                <h2 className="text-[#686868] text-[16px] font-normal">Your Farms</h2>

              </div>
              <div className="p-4 divide-y divide-[#efeff3] overflow-y-auto max-h-[300px]`">
                {yourFarmsPreview.length === 0 ? (
                  <p className="text-[#686868] text-[13px] py-4">No farms yet. Add a farm to get started.</p>
                ) : (
                  yourFarmsPreview.map((farm, idx) => {
                    const farmId = farm.farmId ? String(farm.farmId) : '';
                    const statusKey = normalizeStatus(farm.mappingStatus);
                    const locationText = farm.farmLocation
                      ? farm.farmLocation
                      : (() => {
                        const joined = [farm.farmState, farm.farmLga].filter(Boolean).join(', ');
                        return joined || 'N/A';
                      })();
                    return (
                      <div
                        key={farmId || idx}
                        className="flex items-center justify-between py-3 first:pt-0 last:pb-0"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="text-[#1e1e1e] text-[13px] font-medium">{farm.farmName ?? 'Unnamed Farm'}</p>
                            <span className={`text-[12px] px-2 py-0.5 rounded-full shrink-0 ${statusBadgeClass(statusKey)}`}>
                              {statusLabel(statusKey)}
                            </span>
                          </div>
                          <p className="text-[#686868] text-[13px] mt-0.5 flex items-center gap-1">
                            <MapPin className="w-3 h-3 shrink-0" />
                            <span className="truncate">{locationText}</span>
                          </p>
                        </div>
                        <Link
                          to={farmId ? `/farmer/farms/${farmId}` : '/farmer/farms'}
                          className="text-[#686868] text-[13px] font-medium hover:text-[#059669] shrink-0 flex items-center gap-1 ml-2"
                        >
                          View details
                          <ChevronRight className="w-4 h-4" />
                        </Link>
                      </div>
                    );
                  })
                )}
              </div>

              <div className="px-4 py-3 border-t border-[#e4e4e6] ">
                <Link
                  to="/farmer/farms"
                  className="text-[#686868] border border-[#e4e4e6] rounded-[16px] px-[16px] py-[10px] text-[13px] font-medium hover:text-[#059669] flex items-center justify-center gap-1"
                >
                  See all
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        </>
      )}

      <AddFarmDrawer
        isOpen={addDrawerOpen}
        onClose={() => setAddDrawerOpen(false)}
        farmerId={user?.id ?? null}
        userTypeProp={UserType.FARMER}
        businessCode={bizCode}
        onSuccess={() => {
          setAddDrawerOpen(false);
          refetchAll();
        }}
      />
    </div>
  );
};

export default FarmerDashboard;
