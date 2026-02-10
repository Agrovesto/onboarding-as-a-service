import { Eye, Plus, Upload, Tractor, Book, Map, TrendingUp } from 'lucide-react';
import moment from 'moment';
import { useEffect, useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import { useSelector } from 'react-redux';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';

import { Farm_Mapping_Progress_Icon, Link_Farmer_To_Coop_Icon } from '@/assets/images';
import StatCard from '@/components/dashboard/StatCard';
import AddFarmerDrawer from '@/components/farmer/AddFarmerDrawer';
import BulkUploadModal from '@/components/membership/BulkUploadModal';
import { getMemberships, getMembershipDashboard, getFarmersByMembership } from '@/services/agent';
import { Membership } from '@/services/agent/type';
import { selectBusinessCode } from '@/states/slices/businessReducer';

interface MembershipDashboard {
  totalFarmers?: number;
  totalFarms?: number;
  mappedFarms?: number;
  unmappedFarms?: number;
  inProgressFarms?: number;
  notStartedFarms?: number;
  completedFarms?: number;
}

interface Farmer {
  id: string;
  name: string;
  farmerId: string;
  level: string;
  farms: number;
  landSize: number;
}

const ViewMembership = () => {
  const { membershipId } = useParams<{ membershipId: string }>();
  const navigate = useNavigate();
  const businessCode = useSelector(selectBusinessCode);
  const [membership, setMembership] = useState<Membership | null>(null);
  const [dashboardData, setDashboardData] = useState<MembershipDashboard | null>(null);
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
        const farmersData = response.data.farmers.map((f) => ({
          id: f.farmerUserId,
          name: f.fullName,
          farmerId: f.farmerUserId,
          level: f.farmerLevel,
          farms: f.totalMappedFarms,
          landSize: f.totalFarmSizeHectares,
        }));
        setFarmers(farmersData);
        setTotalPages(response.data.totalPages || 1);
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
      const farmersData = response.data.farmers.map((f) => ({
        id: f.farmerUserId,
        name: f.fullName,
        farmerId: f.farmerUserId,
        level: f.farmerLevel,
        farms: f.totalMappedFarms,
        landSize: f.totalFarmSizeHectares,
      }));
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

  const totalFarms = dashboardData?.totalFarms ?? 0;
  const mappedFarms = dashboardData?.mappedFarms ?? 0;
  const inProgressFarms = dashboardData?.inProgressFarms ?? 0;
  const notStartedFarms = dashboardData?.notStartedFarms ?? 0;
  const completedFarms = dashboardData?.completedFarms ?? mappedFarms;
  const mappingProgress = totalFarms > 0 ? Math.round((completedFarms / totalFarms) * 100) : 0;

  // Chart data for donut chart
  const chartData = [
    { name: 'In Progress', value: inProgressFarms, color: '#D4A574' },
    { name: 'Not Started', value: notStartedFarms, color: '#E4E4E6' },
    { name: 'Completed', value: completedFarms, color: '#059669' },
  ];

  const totalChartValue = inProgressFarms + notStartedFarms + completedFarms;

  return (
    <div className="w-full p-6">
      {/* Breadcrumbs */}
      <div className="mb-4 flex items-center gap-2 text-[14px]">
        <Link to="/agent/membership" className="text-[#686868] hover:text-[#059669]">
          Memberships
        </Link>
        <span className="text-[#686868]">/</span>
        <span className="text-[#059669] font-medium">{membership.name}</span>
      </div>

      {/* Header */}
      <div className="mb-6">
        <h1 className="text-[#1e1e1e] text-[24px] font-semibold mb-2">Membership Profile</h1>
      </div>

      {/* Tabs */}
      <div className="border-b border-[#e4e4e6] mb-6">
        <div className="flex gap-2">
          <button
            onClick={() => setActiveTab('overview')}
            className={`px-4 py-2 text-[16px] leading-[21.12px] font-medium transition-colors ${
              activeTab === 'overview'
                ? 'text-[#059669] border-b-2 border-[#059669]'
                : 'text-[#989898]'
            }`}
          >
            Overview
          </button>
          <button
            onClick={() => setActiveTab('farmers')}
            className={`px-4 py-2 text-[16px] leading-[21.12px] font-medium transition-colors ${
              activeTab === 'farmers'
                ? 'text-[#059669] border-b-2 border-[#059669]'
                : 'text-[#989898]'
            }`}
          >
            Farmers
          </button>
        </div>
      </div>

      {/* Overview Tab */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Membership Information Card */}
          <div className="bg-white border border-[#e4e4e6] rounded-[16px] p-6">
            <div className="flex items-start gap-4">
              <div className="w-16 h-16 rounded-full bg-[#f1f1f3] flex items-center justify-center">
                <img src={Link_Farmer_To_Coop_Icon} alt="Membership" className="w-8 h-8" />
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <h2 className="text-[#1e1e1e] text-[20px] font-semibold">{membership.name}</h2>
                  <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-[#f0fdf4] text-[#059669] text-[12px] font-medium">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#059669]"></span>
                    Active
                  </span>
                </div>
                <div className="space-y-1 text-[#686868] text-[14px]">
                  <p>Membership type: {membership.membershipType || 'N/A'}</p>
                  <p>Date created: {formatDate(membership.onBoardedOn)}</p>
                  <p>Location: {membership.state || 'N/A'}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Snapshot Section */}
          <div>
            <h3 className="text-[#1e1e1e] text-[16px] font-semibold mb-4">
              Snapshot of farmers and farm mapping progress under this membership.
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              <StatCard
                title="Total Farmers"
                value={dashboardData?.totalFarmers ?? 0}
                icon={<Tractor className="w-4 h-4 text-[#059669]" />}
              />
              <StatCard
                title="Total Farms"
                value={totalFarms}
                icon={<Book className="w-4 h-4 text-[#059669]" />}
              />
              <StatCard
                title="Farms Mapped"
                value={completedFarms}
                icon={<Map className="w-4 h-4 text-[#059669]" />}
              />
              <StatCard
                title="Mapping Progress"
                value={`${mappingProgress}%`}
                icon={<TrendingUp className="w-4 h-4 text-[#059669]" />}
              />
            </div>

            {/* Farm Mapping Progress Chart */}
            <div className="bg-white border border-[#e4e4e6] rounded-[16px] p-6">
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
      )}

      {/* Farmers Tab */}
      {activeTab === 'farmers' && (
        <div className="space-y-4">
          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-3">
            <button
              onClick={() => setIsBulkUploadOpen(true)}
              className="flex items-center gap-2 px-4 py-2 bg-white border border-[#e4e4e6] rounded-[12px] text-[#686868] text-[14px] font-medium hover:bg-[#f9f9f9] transition-colors"
            >
              <Upload className="w-4 h-4" />
              Bulk upload
            </button>
            <button
              onClick={() => setIsDrawerOpen(true)}
              className="flex items-center gap-2 px-4 py-2 bg-[#059669] text-white rounded-[12px] text-[14px] font-medium hover:bg-[#047857] transition-colors"
            >
              <Plus className="w-4 h-4" />
              Add farmer
            </button>
          </div>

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
            <div className="bg-white border border-[#e4e4e6] rounded-[16px] overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-[#f9f9f9] border-b border-[#e4e4e6]">
                    <tr>
                      <th className="px-6 py-3 text-left text-[#686868] text-[13px] font-medium">S/n</th>
                      <th className="px-6 py-3 text-left text-[#686868] text-[13px] font-medium">Farmer Name</th>
                      <th className="px-6 py-3 text-left text-[#686868] text-[13px] font-medium">Farmer ID</th>
                      <th className="px-6 py-3 text-left text-[#686868] text-[13px] font-medium">Level</th>
                      <th className="px-6 py-3 text-left text-[#686868] text-[13px] font-medium">Farms</th>
                      <th className="px-6 py-3 text-left text-[#686868] text-[13px] font-medium">Land Size (ha)</th>
                      <th className="px-6 py-3 text-left text-[#686868] text-[13px] font-medium">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e4e4e6]">
                    {farmers.map((farmer, index) => (
                      <tr key={farmer.id || index} className="hover:bg-[#f9f9f9] transition-colors">
                        <td className="px-6 py-4 text-[#1e1e1e] text-[13px]">{index + 1}</td>
                        <td className="px-6 py-4 text-[#1e1e1e] text-[13px] font-medium">{farmer.name || 'N/A'}</td>
                        <td className="px-6 py-4 text-[#686868] text-[13px]">{farmer.farmerId || 'N/A'}</td>
                        <td className="px-6 py-4 text-[#686868] text-[13px]">{farmer.level || 'N/A'}</td>
                        <td className="px-6 py-4 text-[#1e1e1e] text-[13px]">{farmer.farms || 0}</td>
                        <td className="px-6 py-4 text-[#686868] text-[13px]">{farmer.landSize || 0}</td>
                        <td className="px-6 py-4">
                          <button
                            onClick={() => void navigate(`/agent/farmers/view-farmer/${farmer.id}`)}
                            className="flex items-center gap-1 px-3 py-1.5 text-[#059669] text-[13px] font-medium hover:bg-[#f0fdf4] rounded-[8px] transition-colors"
                          >
                            <Eye className="w-4 h-4" />
                            View
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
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
                          className={`px-3 py-1 rounded-[8px] text-[14px] font-medium ${
                            pageNumber === page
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
          membershipId={membershipId}
        />
      )}
    </div>
  );
};

export default ViewMembership;
