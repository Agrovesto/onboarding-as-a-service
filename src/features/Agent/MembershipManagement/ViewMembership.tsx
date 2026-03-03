import { Eye, Plus, Upload } from 'lucide-react';
import moment from 'moment';
import { useEffect, useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import { useSelector } from 'react-redux';
import { useParams, useNavigate, Link, useSearchParams } from 'react-router-dom';
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';

import { Farm_Mapping_Progress_Icon, People_Icon, Total_Farmers_Icon, Farms_Icon } from '@/assets/images';
import StatCard from '@/components/dashboard/StatCard';
import AddFarmerDrawer from '@/components/farmer/AddFarmerDrawer';
import BulkUploadModal from '@/components/membership/BulkUploadModal';
import { getMemberships, getMembershipDashboard, getFarmersByMembership } from '@/services/agent';
import { Membership, MembershipDashboardData } from '@/services/agent/type';
import { selectBusinessCode } from '@/states/slices/businessReducer';



interface Farmer {
  id: string;
  name: string;
  farmerUserId: string;
  level: string;
  farms: number;
  landSize: number;
  dateAdded: string;
}

const ViewMembership = () => {
  const { membershipId } = useParams<{ membershipId: string }>();
  const [searchParams] = useSearchParams();
  const id = searchParams.get('Id') || '';
  console.log("this is the membership id", membershipId);
  console.log("this is the id", id);
  const navigate = useNavigate();
  const businessCode = useSelector(selectBusinessCode);
  const [membership, setMembership] = useState<Membership | null>(null);
  const [dashboardData, setDashboardData] = useState<MembershipDashboardData | null>(null);
  const [farmers, setFarmers] = useState<Farmer[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingFarmers, setIsLoadingFarmers] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'farmers'>('overview');
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isBulkUploadOpen, setIsBulkUploadOpen] = useState(false);
  const [pageNumber, setPageNumber] = useState(1);
  const [pageSize] = useState(10);
  const [totalPages, setTotalPages] = useState(1);

  // Fetch membership details
  useEffect(() => {
    const fetchMembership = async () => {
      if (!businessCode || !membershipId) return;

      setIsLoading(true);
      try {
        const response = await getMemberships({ businessCode });
        const memberships = Array.isArray(response.data) ? response.data : [];
        const foundMembership = memberships.find((m) => m.userId === membershipId || m.id.toString() === membershipId);
        setMembership(foundMembership ?? null);
      } catch (error) {
        console.error('Error fetching membership:', error);
        toast.error('Failed to load membership details');
      } finally {
        setIsLoading(false);
      }
    };

    void fetchMembership();
  }, [businessCode, membershipId]);

  // Fetch dashboard data
  useEffect(() => {
    const fetchDashboard = async () => {
      if (!businessCode || !membershipId || activeTab !== 'overview') return;

      try {
        const response = await getMembershipDashboard({
          businessCode,
          userId: membershipId,
        });
        setDashboardData(response.data);
      } catch (error) {
        console.error('Error fetching dashboard:', error);
      }
    };

    void fetchDashboard();
  }, [businessCode, membershipId, activeTab]);

  // Fetch farmers
  useEffect(() => {
    const fetchFarmers = async () => {
      if (!businessCode || !membershipId || activeTab !== 'farmers') return;

      setIsLoadingFarmers(true);
      try {
        const response = await getFarmersByMembership({
          businessCode,
          userId: membershipId,
          pageNumber,
          pageSize,
        });

        // Map response data to Farmer interface
        // Note: Actual API returns data as array directly, not data.farmers
        const responseData = response.data as unknown as Array<{
          farmerUserId: string;
          fullName: string;
          level: string;
          totalFarms: number;
          landSize: number;
          dateAdded: string;
          id: string;
        }>;
        const farmersData = Array.isArray(responseData)
          ? responseData.map((f) => ({
            id: f.id,
            name: f.fullName,
            farmerUserId: f.farmerUserId,
            level: f.level,
            farms: f.totalFarms,
            landSize: f.landSize,
            dateAdded: f.dateAdded,
          }))
          : [];
        setFarmers(farmersData);
        // totalPages is at root level in actual response
        const responseWithPages = response as unknown as { totalPages?: number };
        setTotalPages(responseWithPages.totalPages ?? 1);
      } catch (error) {
        console.error('Error fetching farmers:', error);
        toast.error('Failed to load farmers');
      } finally {
        setIsLoadingFarmers(false);
      }
    };

    void fetchFarmers();
  }, [businessCode, membershipId, activeTab, pageNumber, pageSize]);

  const formatDate = (dateString: string | undefined): string => {
    if (!dateString) return 'N/A';
    return moment(dateString).format('MMM DD, YYYY');
  };

  const handlePageChange = (page: number) => {
    if (page < 1 || page > totalPages) return;
    setPageNumber(page);
  };

  const refreshFarmers = useCallback(async () => {
    if (!businessCode || !membershipId) return;
    setIsLoadingFarmers(true);
    try {
      const response = await getFarmersByMembership({
        businessCode,
        userId: membershipId,
        pageNumber,
        pageSize,
      });
      // Note: Actual API returns data as array directly, not data.farmers
      const responseData = response.data as unknown as Array<{
        farmerUserId: string;
        fullName: string;
        level: string;
        totalFarms: number;
        landSize: number;
        dateAdded: string;
        id: string;
      }>;
      const farmersData = Array.isArray(responseData)
        ? responseData.map((f) => ({
          id: f.id,
          name: f.fullName,
          farmerUserId: f.farmerUserId,
          level: f.level,
          farms: f.totalFarms,
          landSize: f.landSize,
          dateAdded: f.dateAdded,
        }))
        : [];
      setFarmers(farmersData);
    } catch (error) {
      console.error('Error fetching farmers:', error);
    } finally {
      setIsLoadingFarmers(false);
    }
  }, [businessCode, membershipId, pageNumber, pageSize]);

  const handleDrawerClose = () => {
    setIsDrawerOpen(false);
    // Refresh farmers list
    if (activeTab === 'farmers') {
      void refreshFarmers();
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-[#059669]"></div>
      </div>
    );
  }

  if (!membership) {
    return (
      <div className="p-6">
        <div className="bg-white border border-[#e4e4e6] rounded-[16px] p-12 text-center">
          <p className="text-[#686868] text-[14px]">Membership not found</p>
        </div>
      </div>
    );
  }

  const summary = dashboardData?.summary;
  const mappingProgress = dashboardData?.mappingProgress;
  const totalFarmers = summary?.totalFarmers ?? 0;
  const totalFarms = summary?.totalFarms ?? 0;
  const inProgressFarms = mappingProgress?.inProgress ?? 0;
  const notStartedFarms = mappingProgress?.notStarted ?? 0;
  const completedFarms = mappingProgress?.completed ?? summary?.farmsMapped ?? 0;
  const mappingProgressPercentage = summary?.mappingProgressPercentage ?? 0;

  // Chart data for donut chart
  const chartData = [
    { name: 'In Progress', value: inProgressFarms, color: '#D4A574' },
    { name: 'Not Started', value: notStartedFarms, color: '#E4E4E6' },
    { name: 'Completed', value: completedFarms, color: '#059669' },
  ];

  const totalChartValue = inProgressFarms + notStartedFarms + completedFarms;

  // Use dashboard membership when available, else fall back to list membership
  const displayMembership = {
    name: dashboardData?.membership.name ?? membership.name,
    status: dashboardData?.membership.status ?? 'Active',
    membershipType: dashboardData?.membership.membershipType ?? membership.membershipType,
    dateCreated: dashboardData?.membership.dateCreated ?? membership.onBoardedOn,
    location: dashboardData?.membership.location ?? membership.state,
  };

  return (
    <div className="w-full">
      {/* Breadcrumbs */}
      <div className="mb-4 border-b border-[#e4e4e6] p-4">
        <div className="flex items-center gap-2 text-[16px]">
          <Link to="/agent/membership" className="text-[#686868] hover:text-[#059669]">
            Memberships
          </Link>
          <span className="text-[#686868] font-medium">&gt;</span>
          <span className="text-[#059669] font-medium">{membership.name}</span>
        </div>
      </div>

      {/* Tabs */}
      <div className="mb-6 border-b border-[#e4e4e6] px-4 flex items-center justify-between relative">
        <div className="flex gap-2">
          <button
            onClick={() => setActiveTab('overview')}
            className={`px-4 py-2 text-[16px] leading-[21.12px] font-medium transition-colors ${activeTab === 'overview'
              ? 'text-[#059669] border-b-2 border-[#059669]'
              : 'text-[#989898]'
              }`}
          >
            Overview
          </button>
          <button
            onClick={() => setActiveTab('farmers')}
            className={`px-4 py-2 text-[16px] leading-[21.12px] font-medium transition-colors ${activeTab === 'farmers'
              ? 'text-[#059669] border-b-2 border-[#059669]'
              : 'text-[#989898]'
              }`}
          >
            Farmers
          </button>
        </div>


        {activeTab === 'farmers' && (
          <div className="flex items-center justify-end gap-3 absolute right-4 -top-2 z-10">
            <button
              onClick={() => setIsBulkUploadOpen(true)}
              className="flex items-center gap-2 px-4 py-2 bg-white border border-[#e4e4e6] rounded-[12px] text-[#686868] text-[14px] font-medium hover:bg-[#f9f9f9] transition-colors"
            >
              <Upload className="w-4 h-4" />
              Bulk upload
            </button>
            <button
              onClick={() => setIsDrawerOpen(true)}
              className="flex items-center gap-2 px-4 py-2 bg-[#059669] text-white shadow-[0px_1px_2px_0px_rgba(12,156,111,0.48),0px_0px_0px_1px_#10d194] rounded-[12px] text-[14px] font-medium hover:bg-[#047857] transition-colors"
            >
              <Plus className="w-4 h-4" />
              Add farmer
            </button>
          </div>
        )}
      </div>

      {/* Overview Tab */}
      {activeTab === 'overview' && (
        <div className="space-y-6 lg:mb-0 mb-20">
          {/* Membership Information Card - use dashboard data when available */}
          <div className="bg-white border border-[#e4e4e6] rounded-[16px] p-6 m-4">
            <div className="flex items-start gap-[24px] flex-col">
              <div className="flex items-start gap-2 flex-col">
                <img src={People_Icon} alt="Membership" className="" />
                <div className="flex items-start gap-2 ">
                  <h2 className="text-[#1e1e1e] text-[16px] font-medium">
                    {displayMembership.name}
                  </h2>
                  <span className="inline-flex items-center gap-1 px-[12px] py-[2px] rounded-full border border-[#EFEFF3] text-[#6A6A6A] text-[12px] font-medium">
                    <span className="w-1 h-1 rounded-full bg-[#16A34A]"></span>
                    {displayMembership.status}
                  </span>
                </div>
              </div>

              <div className=" flex items-start gap-2 flex-col">
                <div className=" flex  items-start gap-2 text-[#686868] text-[14px]">
                  <div className="flex flex-col items-start gap-2"><span className="text-[#989898] text-[14px] font-medium">Membership type</span> <span className="text-[#1e1e1e] text-[14px] font-medium">{displayMembership.membershipType || 'N/A'}</span></div>
                  <div className="flex flex-col items-start gap-2"><span className="text-[#989898] text-[14px] font-medium">Date created</span> <span className="text-[#1e1e1e] text-[14px] font-medium">{formatDate(displayMembership.dateCreated)}</span></div>
                  <div className="flex flex-col items-start gap-2"><span className="text-[#989898] text-[14px] font-medium">Location</span> <span className="text-[#1e1e1e] text-[14px] font-medium">{displayMembership.location || 'N/A'}</span></div>
                </div>
              </div>
            </div>
          </div>

          <div className='  border-y border-[#e4e4e6] px-[16px] py-[12px]'>
            <h3 className="text-[#989898] text-[14px] font-medium`">
              Snapshot of farmers and farm mapping progress under this membership.
            </h3>
          </div>
          {/* Snapshot Section - 2 Column Layout */}
          <div className="p-4">
            <div className="flex flex-col lg:flex-row gap-4">
              {/* Left Column - 2x2 Grid of StatCards */}
              <div className="grid grid-cols-2 gap-4 flex-1">
                <StatCard
                  title="Total Farmers"
                  value={totalFarmers}
                  icon={<img src={Total_Farmers_Icon} alt="Total Farmers" className="" />}
                />
                <StatCard
                  title="Total Farms"
                  value={totalFarms}
                  icon={<img src={Farms_Icon} alt="Total Farms" className="" />}
                />
                <StatCard
                  title="Farms Mapped"
                  value={completedFarms}
                  icon={<img src={Farms_Icon} alt="Farms Mapped" className="" />}
                />
                <StatCard
                  title="Mapping Progress"
                  value={mappingProgressPercentage}
                  icon={<img src={Farm_Mapping_Progress_Icon} alt="Mapping Progress" className="" />}
                />
              </div>

              {/* Right Column - Farm Mapping Progress Chart */}
              <div className="bg-white border border-[#e4e4e6] rounded-[16px] p-6 flex-1">
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-7 h-7 rounded-full bg-[#f1f1f3] flex items-center justify-center">
                    <img src={Farm_Mapping_Progress_Icon} alt="Farm Mapping Progress" className="" />
                  </div>
                  <span className="text-[#686868] text-[13px] font-medium">Farm Mapping Progress</span>
                </div>

                <div className="flex flex-col lg:flex-row items-center gap-8">
                  {/* Donut Chart */}
                  <div className="relative w-[200px] h-[200px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={chartData}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={90}
                          paddingAngle={2}
                          dataKey="value"
                          startAngle={90}
                          endAngle={-270}
                        >
                          {chartData.map((entry) => (
                            <Cell key={`cell-${entry.name}`} fill={entry.color} />
                          ))}
                        </Pie>
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-[#666] text-[14px] font-medium">Total</span>
                      <span className="text-[#333] text-[20px] font-bold">{totalChartValue || totalFarms}</span>
                    </div>
                  </div>

                  {/* Legend */}
                  <div className="flex flex-col gap-3">
                    {chartData.map((item) => (
                      <div key={item.name} className="flex items-center gap-3">
                        <div
                          className="w-4 h-4 rounded-full"
                          style={{ backgroundColor: item.color }}
                        ></div>
                        <span className="text-[#686868] text-[14px]">
                          {item.name}: {item.value} farms
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Farmers Tab */}
      {activeTab === 'farmers' && (
        <div className="space-y-4">
          {/* Action Buttons */}


          {/* Farmers Table */}
          {isLoadingFarmers && (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-[#059669]"></div>
            </div>
          )}
          {!isLoadingFarmers && farmers.length === 0 && (
            <div className="bg-white border border-[#e4e4e6] rounded-[16px] p-12 text-center">
              <p className="text-[#686868] text-[14px]">No farmers found</p>
            </div>
          )}
          {!isLoadingFarmers && farmers.length > 0 && (
            <div className="bg-white overflow-hidden px-4">
              {/* Desktop Table View */}
              <div className="hidden lg:block">
                {/* Table Header */}
                <div className="bg-[#fafafa] border rounded-[12px] border-[#e4e4e6] grid grid-cols-7 items-center">
                  <div className="px-4 py-[10px] text-left">
                    <span className="text-[#686868] text-[13px] font-regular">S/n</span>
                  </div>
                  <div className="px-4 py-[10px] text-left">
                    <span className="text-[#686868] text-[13px] font-regular">Farmer Name</span>
                  </div>
                  <div className="px-4 py-[10px] text-left">
                    <span className="text-[#686868] text-[13px] font-regular">Farmer ID</span>
                  </div>
                  <div className="px-4 py-[10px] text-left">
                    <span className="text-[#686868] text-[13px] font-regular">Level</span>
                  </div>
                  <div className="px-4 py-[10px] text-left">
                    <span className="text-[#686868] text-[13px] font-regular">Farms</span>
                  </div>
                  <div className="px-4 py-[10px] text-left">
                    <span className="text-[#686868] text-[13px] font-regular">Land Size (ha)</span>
                  </div>
                  <div className="px-4 py-[10px] text-left">
                    <span className="text-[#686868] text-[13px] font-regular">Action</span>
                  </div>
                </div>

                {/* Table Body */}
                <div className="divide-y divide-[#efeff3]">
                  {farmers.map((farmer, index) => (
                    <div
                      key={farmer.id || index}
                      className="grid grid-cols-7 items-center hover:bg-[#fafafa] transition-colors"
                    >
                      {/* S/n */}
                      <div className="px-4 py-[14px] text-left">
                        <span className="text-[#686868] text-[13px]">{index + 1}</span>
                      </div>

                      {/* Farmer Name */}
                      <div className="px-4 py-[14px] text-left">
                        <span className="text-[#686868] text-[13px]">{farmer.name || 'N/A'}</span>
                      </div>

                      {/* Farmer ID */}
                      <div className="px-4 py-[14px] text-left">
                        <span className="text-[#686868] text-[13px] break-words">
                          {farmer.farmerUserId || 'N/A'}
                        </span>
                      </div>

                      {/* Level */}
                      <div className="px-4 py-[14px] text-left">
                        <span className="text-[#686868] text-[13px]">{farmer.level || 'N/A'}</span>
                      </div>

                      {/* Farms */}
                      <div className="px-4 py-[14px] text-left">
                        <span className="text-[#686868] text-[13px]">{farmer.farms || 0}</span>
                      </div>

                      {/* Land Size */}
                      <div className="px-4 py-[14px] text-left">
                        <span className="text-[#686868] text-[13px]">{farmer.landSize || 0}</span>
                      </div>

                      {/* Action */}
                      <div className="px-4 py-[13px] flex items-center justify-left">
                        <button
                          onClick={() => void navigate(`/agent/farmers/view-farmer/${farmer.farmerUserId}?Id=${farmer.id}`)}
                          className="bg-white border border-[#e8e8e8] rounded-[12px] px-3 py-[10px] hover:bg-[#f1f1f3] transition-colors flex items-center gap-2"
                        >
                          <Eye className="w-[14px] h-[14px] text-[#686868]" />
                          <span className="text-[#686868] text-[13px] font-medium">View</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Mobile Card View */}
              <div className="lg:hidden space-y-4 p-4">
                {farmers.map((farmer, index) => (
                  <div
                    key={farmer.id || index}
                    className="bg-white border border-[#e4e4e6] rounded-[12px] p-4"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-[#686868] text-[13px]">S/n</span>
                        <span className="text-[#1e1e1e] text-[13px] font-medium">{index + 1}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-[#686868] text-[13px]">Farmer Name</span>
                        <span className="text-[#1e1e1e] text-[13px] font-medium">{farmer.name || 'N/A'}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-[#686868] text-[13px]">Farmer ID</span>
                        <span className="text-[#686868] text-[13px]">{farmer.farmerUserId || 'N/A'}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-[#686868] text-[13px]">Level</span>
                        <span className="text-[#686868] text-[13px]">{farmer.level || 'N/A'}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-[#686868] text-[13px]">Farms</span>
                        <span className="text-[#686868] text-[13px]">{farmer.farms || 0}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-[#686868] text-[13px]">Land Size (ha)</span>
                        <span className="text-[#686868] text-[13px]">{farmer.landSize || 0}</span>
                      </div>
                      <div className="flex items-center justify-end pt-2">
                        <button
                          onClick={() => void navigate(`/agent/farmers/view-farmer/${farmer.farmerUserId}?Id=${farmer.id}`)}
                          className="bg-white border border-[#e8e8e8] rounded-[12px] px-3 py-[10px] hover:bg-[#f1f1f3] transition-colors"
                        >
                          <Eye className="w-[14px] h-[14px] text-[#686868]" />

                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="px-6 py-4 border-t border-[#e4e4e6] flex items-center justify-between">
                  <button
                    onClick={() => handlePageChange(pageNumber - 1)}
                    disabled={pageNumber === 1}
                    className="px-4 py-2 border border-[#e4e4e6] rounded-[8px] text-[#686868] text-[14px] font-medium hover:bg-[#f9f9f9] disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Prev
                  </button>
                  <div className="flex items-center gap-2">
                    {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                      const page = i + 1;
                      return (
                        <button
                          key={page}
                          onClick={() => handlePageChange(page)}
                          className={`px-3 py-1 rounded-[8px] text-[14px] font-medium ${pageNumber === page
                            ? 'bg-[#059669] text-white'
                            : 'text-[#686868] hover:bg-[#f9f9f9]'
                            }`}
                        >
                          {page}
                        </button>
                      );
                    })}
                  </div>
                  <button
                    onClick={() => handlePageChange(pageNumber + 1)}
                    disabled={pageNumber === totalPages}
                    className="px-4 py-2 border border-[#e4e4e6] rounded-[8px] text-[#686868] text-[14px] font-medium hover:bg-[#f9f9f9] disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Next
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Add Farmer Drawer */}
      <AddFarmerDrawer isOpen={isDrawerOpen} onClose={handleDrawerClose} />

      {/* Bulk Upload Modal */}
      {businessCode && (
        <BulkUploadModal
          isOpen={isBulkUploadOpen}
          onClose={() => setIsBulkUploadOpen(false)}
          onSuccess={handleDrawerClose}
          businessCode={businessCode}
          membershipIds={id ? [id] : []}
        />
      )}
    </div>
  );
};

export default ViewMembership;
