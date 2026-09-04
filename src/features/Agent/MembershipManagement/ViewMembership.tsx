import { Check, Eye, Filter, Plus, Search, Upload } from 'lucide-react';
import moment from 'moment';
import { useEffect, useState, useCallback, useRef, useMemo } from 'react';
import toast from 'react-hot-toast';
import { useSelector } from 'react-redux';
import { useParams, useNavigate, Link, useSearchParams } from 'react-router-dom';
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';

import { Farm_Mapping_Progress_Icon, People_Icon, Total_Farmers_Icon, Farms_Icon } from '@/assets/images';
import StatCard from '@/components/dashboard/StatCard';
import AddFarmerDrawer from '@/components/farmer/AddFarmerDrawer';
import BulkUploadModal from '@/components/membership/BulkUploadModal';
import TablePagination from '@/components/ui/TablePagination';
import { getMemberships, getFarmersByMembership } from '@/services/agent';
import { Membership } from '@/services/agent/type';
import { getMembershipDashboard } from '@/services/membership';
import { MembershipDashboardData } from '@/services/membership/type';
import { selectBusinessCode } from '@/states/slices/businessReducer';
import { getApiErrorMessage } from '@/utils/getApiErrorMessage';



interface Farmer {
  id: string;
  name: string;
  farmerUserId: string;
  level: string;
  farms: number;
  landSize: number;
  dateAdded: string;
}

type FarmerApiRow = {
  farmerUserId: string;
  fullName: string;
  level?: string;
  farmerLevel?: string;
  totalFarms?: number;
  totalMappedFarms?: number;
  landSize?: number;
  totalFarmSizeHectares?: number;
  dateAdded?: string;
  id?: string | number;
};

/**
 * Returns true when the farmers API payload includes a list we can render,
 * even if `succeeded` is false (backend quirk: Agrovesto-003 with data).
 *
 * @param data - Raw `response.data`
 * @returns Whether a farmer list is present
 */
const hasMembershipFarmersList = (data: unknown): boolean => {
  if (Array.isArray(data)) return true;
  return data != null && typeof data === 'object' && Array.isArray((data as { farmers?: unknown }).farmers);
};

/**
 * Normalizes membership farmers API payloads into UI farmer rows.
 * Accepts either a bare array or `{ farmers: [...] }`.
 *
 * @param data - Raw `response.data` from getFarmersByMembership
 * @returns Mapped farmer rows for the table
 */
const mapMembershipFarmersResponse = (data: unknown): Farmer[] => {
  let rows: FarmerApiRow[] = [];
  if (Array.isArray(data)) {
    rows = data as FarmerApiRow[];
  } else if (data != null && typeof data === 'object' && Array.isArray((data as { farmers?: unknown }).farmers)) {
    rows = (data as { farmers: FarmerApiRow[] }).farmers;
  }

  return rows.map((farmer) => ({
    id: String(farmer.id ?? farmer.farmerUserId),
    name: farmer.fullName,
    farmerUserId: farmer.farmerUserId,
    level: farmer.level ?? farmer.farmerLevel ?? '',
    farms: farmer.totalFarms ?? farmer.totalMappedFarms ?? 0,
    landSize: farmer.landSize ?? farmer.totalFarmSizeHectares ?? 0,
    dateAdded: farmer.dateAdded ?? '',
  }));
};

/**
 * Resolves pagination total pages from a membership farmers response.
 *
 * @param response - Full API response object
 * @returns Total pages (minimum 1)
 */
const resolveFarmersTotalPages = (response: unknown): number => {
  const typed = response as {
    totalPages?: number;
    data?: { totalPages?: number };
  };
  return typed.totalPages ?? typed.data?.totalPages ?? 1;
};

/**
 * Resolves a user-facing API message, falling back when message is null/empty.
 *
 * @param message - Backend message field (may be null at runtime)
 * @param fallback - Default toast copy
 * @returns Non-empty error string
 */
const resolveApiMessage = (message: string | null | undefined, fallback: string): string => {
  const trimmed = (message ?? '').trim();
  return trimmed || fallback;
};

const ViewMembership = () => {
  const { membershipId } = useParams<{ membershipId: string }>();
  const [searchParams] = useSearchParams();
  const id = searchParams.get('Id') ?? '';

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
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [levelFilter, setLevelFilter] = useState<string>('all');
  const [dateSort, setDateSort] = useState<'none' | 'newest' | 'oldest'>('none');
  const [searchQuery, setSearchQuery] = useState('');
  const filterDropdownRef = useRef<HTMLDivElement | null>(null);

  const useClientPaging =
    searchQuery.trim().length > 0 || levelFilter !== 'all' || dateSort !== 'none';
  const fetchPageNumber = useClientPaging ? 1 : pageNumber;
  const fetchPageSize = useClientPaging ? 1000 : pageSize;

  // Fetch membership details
  useEffect(() => {
    const fetchMembership = async () => {
      if (!businessCode || !membershipId) return;

      setIsLoading(true);
      try {
        const response = await getMemberships({ businessCode });
        if (response.succeeded === false) {
          toast.error(resolveApiMessage(response.message, 'Failed to load membership details'));
          setMembership(null);
          return;
        }
        const memberships = Array.isArray(response.data) ? response.data : [];
        const foundMembership = memberships.find((m) => m.userId === membershipId || m.id.toString() === membershipId);
        setMembership(foundMembership ?? null);
      } catch (error) {
        console.error('Error fetching membership:', error);
        toast.error(getApiErrorMessage(error, 'Failed to load membership details'));
        setMembership(null);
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
        if (response.succeeded === false) {
          setDashboardData(null);
          toast.error(resolveApiMessage(response.message, 'Failed to load membership dashboard'));
          return;
        }
        setDashboardData(response.data);
      } catch (error) {
        console.error('Error fetching dashboard:', error);
        setDashboardData(null);
        toast.error(getApiErrorMessage(error, 'Failed to load membership dashboard'));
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
          pageNumber: fetchPageNumber,
          pageSize: fetchPageSize,
        });

        // Backend may return succeeded:false with a valid data array (e.g. Agrovesto-003).
        if (hasMembershipFarmersList(response.data)) {
          setFarmers(mapMembershipFarmersResponse(response.data));
          if (!useClientPaging) {
            setTotalPages(resolveFarmersTotalPages(response));
          }
          return;
        }

        if (response.succeeded === false) {
          setFarmers([]);
          setTotalPages(1);
          toast.error(resolveApiMessage(response.message, 'Failed to load farmers'));
          return;
        }

        setFarmers([]);
        setTotalPages(1);
      } catch (error) {
        console.error('Error fetching farmers:', error);
        setFarmers([]);
        setTotalPages(1);
        toast.error(getApiErrorMessage(error, 'Failed to load farmers'));
      } finally {
        setIsLoadingFarmers(false);
      }
    };

    void fetchFarmers();
  }, [businessCode, membershipId, activeTab, fetchPageNumber, fetchPageSize, useClientPaging]);

  const formatDate = (dateString: string | undefined): string => {
    if (!dateString) return 'N/A';
    return moment(dateString).format('MMM DD, YYYY');
  };

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (filterDropdownRef.current && !filterDropdownRef.current.contains(event.target as Node)) {
        setIsFilterOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  useEffect(() => {
    setPageNumber(1);
  }, [searchQuery, levelFilter, dateSort]);

  const refreshFarmers = useCallback(async () => {
    if (!businessCode || !membershipId) return;
    setIsLoadingFarmers(true);
    try {
      const response = await getFarmersByMembership({
        businessCode,
        userId: membershipId,
        pageNumber: fetchPageNumber,
        pageSize: fetchPageSize,
      });
      if (hasMembershipFarmersList(response.data)) {
        setFarmers(mapMembershipFarmersResponse(response.data));
        if (!useClientPaging) {
          setTotalPages(resolveFarmersTotalPages(response));
        }
        return;
      }
      if (response.succeeded === false) {
        setFarmers([]);
        setTotalPages(1);
        toast.error(resolveApiMessage(response.message, 'Failed to load farmers'));
        return;
      }
      setFarmers([]);
      setTotalPages(1);
    } catch (error) {
      console.error('Error fetching farmers:', error);
      toast.error(getApiErrorMessage(error, 'Failed to load farmers'));
    } finally {
      setIsLoadingFarmers(false);
    }
  }, [businessCode, membershipId, fetchPageNumber, fetchPageSize, useClientPaging]);

  const handleDrawerClose = () => {
    setIsDrawerOpen(false);
    // Refresh farmers list
    if (activeTab === 'farmers') {
      void refreshFarmers();
    }
  };

  const filteredFarmersAll = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const bySearch =
      query.length === 0
        ? farmers
        : farmers.filter((farmer) =>
          farmer.name.toLowerCase().includes(query) ||
          farmer.farmerUserId.toLowerCase().includes(query) ||
          farmer.level.toLowerCase().includes(query)
        );
    const byLevel =
      levelFilter === 'all'
        ? bySearch
        : bySearch.filter((farmer) => farmer.level.toLowerCase() === levelFilter.toLowerCase());
    if (dateSort === 'none') return byLevel;
    return [...byLevel].sort((first, second) => {
      const firstTime = first.dateAdded ? new Date(first.dateAdded).getTime() : 0;
      const secondTime = second.dateAdded ? new Date(second.dateAdded).getTime() : 0;
      return dateSort === 'newest' ? secondTime - firstTime : firstTime - secondTime;
    });
  }, [farmers, searchQuery, levelFilter, dateSort]);

  const filteredFarmers = useClientPaging
    ? filteredFarmersAll.slice((pageNumber - 1) * pageSize, pageNumber * pageSize)
    : filteredFarmersAll;

  useEffect(() => {
    if (!useClientPaging) return;
    setTotalPages(Math.max(1, Math.ceil(filteredFarmersAll.length / pageSize)));
  }, [useClientPaging, filteredFarmersAll.length, pageSize]);

  const hasActiveFilters = levelFilter !== 'all' || dateSort !== 'none' || searchQuery.trim().length > 0;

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

  const levelOptions = Array.from(new Set(farmers.map((farmer) => farmer.level).filter(Boolean))).sort((a, b) =>
    a.localeCompare(b)
  );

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
            <div className="flex items-center gap-2 px-4 py-2 bg-white border border-[#e4e4e6] rounded-[12px] w-[260px]">
              <Search className="w-4 h-4 text-[#686868]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search farmer name, ID or level"
                className="w-full bg-transparent text-[13px] text-[#1e1e1e] placeholder:text-[#989898] outline-none"
              />
            </div>
            <div className="relative" ref={filterDropdownRef}>
              <button
                onClick={() => setIsFilterOpen((prev) => !prev)}
                className="flex items-center gap-2 px-4 py-2 bg-white border border-[#e4e4e6] rounded-[12px] text-[#686868] text-[14px] font-medium hover:bg-[#f9f9f9] transition-colors"
              >
                <Filter className="w-4 h-4" />
                Filter
              </button>
              {isFilterOpen && (
                <div className="absolute right-0 top-12 w-[240px] rounded-[12px] border border-[#e4e4e6] bg-white p-3 shadow-lg">
                  <p className="text-[12px] font-medium text-[#686868] mb-2">Level</p>
                  <div className="space-y-1 mb-3">
                    <button
                      onClick={() => setLevelFilter('all')}
                      className="w-full flex items-center justify-between px-2 py-1.5 rounded-[8px] hover:bg-[#f7f7f7] text-[13px] text-left"
                    >
                      <span>All levels</span>
                      {levelFilter === 'all' && <Check className="w-4 h-4 text-[#059669]" />}
                    </button>
                    {levelOptions.map((level) => (
                      <button
                        key={level}
                        onClick={() => setLevelFilter(level)}
                        className="w-full flex items-center justify-between px-2 py-1.5 rounded-[8px] hover:bg-[#f7f7f7] text-[13px] text-left"
                      >
                        <span>{level}</span>
                        {levelFilter.toLowerCase() === level.toLowerCase() && (
                          <Check className="w-4 h-4 text-[#059669]" />
                        )}
                      </button>
                    ))}
                  </div>
                  <p className="text-[12px] font-medium text-[#686868] mb-2">Date added</p>
                  <div className="space-y-1 mb-3">
                    <button
                      onClick={() => setDateSort('newest')}
                      className="w-full flex items-center justify-between px-2 py-1.5 rounded-[8px] hover:bg-[#f7f7f7] text-[13px] text-left"
                    >
                      <span>Newest first</span>
                      {dateSort === 'newest' && <Check className="w-4 h-4 text-[#059669]" />}
                    </button>
                    <button
                      onClick={() => setDateSort('oldest')}
                      className="w-full flex items-center justify-between px-2 py-1.5 rounded-[8px] hover:bg-[#f7f7f7] text-[13px] text-left"
                    >
                      <span>Oldest first</span>
                      {dateSort === 'oldest' && <Check className="w-4 h-4 text-[#059669]" />}
                    </button>
                  </div>
                  <button
                    onClick={() => {
                      setLevelFilter('all');
                      setDateSort('none');
                      setSearchQuery('');
                    }}
                    className="w-full text-left px-2 py-1.5 rounded-[8px] hover:bg-[#f7f7f7] text-[13px] text-[#686868]"
                  >
                    Clear filters
                  </button>
                </div>
              )}
            </div>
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
                  icon_title_vertical={true}
                />
                <StatCard
                  title="Total Farms"
                  value={totalFarms}
                  icon={<img src={Farms_Icon} alt="Total Farms" className="" />}
                  icon_title_vertical={true}
                />
                <StatCard
                  title="Farms Mapped"
                  value={completedFarms}
                  icon={<img src={Farms_Icon} alt="Farms Mapped" className="" />}
                  icon_title_vertical={true}
                />
                <StatCard
                  title="Mapping Progress"
                  value={mappingProgressPercentage}
                  icon={<img src={Farm_Mapping_Progress_Icon} alt="Mapping Progress" className="" />}
                  icon_title_vertical={true}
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
          {!isLoadingFarmers && filteredFarmers.length === 0 && (
            <div className="bg-white border border-[#e4e4e6] rounded-[16px] p-12 text-center">
              <p className="text-[#686868] text-[14px]">
                {hasActiveFilters ? 'No farmers match the selected filter' : 'No farmers found'}
              </p>
            </div>
          )}
          {!isLoadingFarmers && filteredFarmers.length > 0 && (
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
                  {filteredFarmers.map((farmer, index) => (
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
                {filteredFarmers.map((farmer, index) => (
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
              <TablePagination
                pageNumber={pageNumber}
                totalPages={totalPages}
                onPageChange={setPageNumber}
                variant="numbered"
                showEllipsis={false}
                className="border-t border-[#e4e4e6] px-6 py-4"
              />
            </div>
          )}
        </div>
      )}

      {/* Add Farmer Drawer — pass cooperative id so create-profile links the farmer */}
      <AddFarmerDrawer
        isOpen={isDrawerOpen}
        onClose={handleDrawerClose}
        agentCooperativeIds={[id !== '' ? id : String(membership.id)]}
        assignedMembershipName={membership.name}
      />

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
