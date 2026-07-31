/* eslint-disable @typescript-eslint/no-unnecessary-condition */
import { ChevronDown, Filter, MoreHorizontal, Search, Eye, Upload } from 'lucide-react';
import moment from 'moment';
import { useCallback, useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { useLocation, useNavigate } from 'react-router-dom';

import { Plus_Icon } from '@/assets/images';
import AddFarmDrawer from '@/components/farm/AddFarmDrawer';
import AddFarmerDrawer from '@/components/farmer/AddFarmerDrawer';
import BulkUploadModal from '@/components/membership/BulkUploadModal';
import TablePagination from '@/components/ui/TablePagination';
import { useAppSelector } from '@/hooks';
import { Farmers, FarmListItem } from '@/services/agent/type';
import { getAllFarmsByMembership, getMembershipFarmers } from '@/services/membership';
import { selectUser } from '@/states/slices/authReducer';
import { selectBusinessCode } from '@/states/slices/businessReducer';
import { UserType } from '@/utils/functions/Enums';
import { getApiErrorMessage } from '@/utils/getApiErrorMessage';

interface MembershipFarmerRow {
  id: number;
  farmerUserId: string;
  fullName: string;
  state: string;
  lga: string;
  mappingStatus: string;
  dateAdded: string;
}

/**
 * Resolves a user-facing API message, falling back when message is null/empty.
 *
 * @param message - Backend message field (may be null at runtime)
 * @param fallback - Default toast copy
 * @returns Non-empty error string
 */
const resolveApiMessage = (message: string | null | undefined, fallback: string): string => {
  const trimmed = typeof message === 'string' ? message.trim() : '';
  return trimmed || fallback;
};

const MembershipFarmersList = () => {
  const navigate = useNavigate();
  const location = useLocation() as unknown as { state?: { activeTab?: 'Farmers' | 'Farms' } | null };
  const businessCode = useAppSelector(selectBusinessCode);
  const user = useAppSelector(selectUser);
  const [farmers, setFarmers] = useState<MembershipFarmerRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'Farmers' | 'Farms'>(
    location.state?.activeTab ?? 'Farmers'
  );
  const [pageNumber, setPageNumber] = useState(1);
  const [pageSize] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [dropdownIndex, setDropdownIndex] = useState<number | null>(null);
  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const [search, setSearch] = useState('');
  const [mappingFilter, setMappingFilter] = useState<'all' | 'mapped' | 'unmapped'>('all');
  const [dateFilter, setDateFilter] = useState<'none' | 'newest' | 'oldest'>('none');
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isBulkUploadOpen, setIsBulkUploadOpen] = useState(false);
  const [isAddFarmDrawerOpen, setIsAddFarmDrawerOpen] = useState(false);

  const [farms, setFarms] = useState<FarmListItem[]>([]);
  const [farmsLoading, setFarmsLoading] = useState(false);
  const [farmDropdownIndex, setFarmDropdownIndex] = useState<number | null>(null);
  const farmDropdownRef = useRef<HTMLDivElement | null>(null);
  const filterRef = useRef<HTMLDivElement | null>(null);

  const getFarmers = useCallback(async () => {
    if (!businessCode) return;
    setIsLoading(true);
    try {
      const response = await getMembershipFarmers({
        businessCode,
        pageNumber,
        pageSize,
      });

      // Prefer list data even when succeeded is false (backend quirk with valid rows).
      if (Array.isArray(response.data)) {
        const rows: MembershipFarmerRow[] = response.data.map((f) => ({
          id: f.id,
          farmerUserId: f.farmerUserId ?? '',
          fullName: f.fullName ?? 'N/A',
          state: f.state ?? 'N/A',
          lga: f.lga ?? 'N/A',
          mappingStatus: f.mappingStatus ?? f.level ?? 'N/A',
          dateAdded: f.dateAdded ?? '',
        }));
        setFarmers(rows);
        setTotalPages(
          typeof response.totalPages === 'number' && response.totalPages > 0
            ? response.totalPages
            : Math.max(1, Math.ceil((response.count ?? rows.length) / pageSize)),
        );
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
      console.error('Error fetching membership farmers:', error);
      setFarmers([]);
      setTotalPages(1);
      toast.error(getApiErrorMessage(error, 'Failed to load farmers'));
    } finally {
      setIsLoading(false);
    }
  }, [businessCode, pageNumber, pageSize]);

  useEffect(() => {
    if (activeTab === 'Farmers') {
      void getFarmers();
    }
  }, [activeTab, getFarmers]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownIndex(null);
      }
      if (filterRef.current && !filterRef.current.contains(e.target as Node)) {
        setIsFilterOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const filteredFarmers = farmers
    .filter((f) => {
      const query = search.trim().toLowerCase();
      if (!query) return true;
      return (
        f.fullName.toLowerCase().includes(query) ||
        f.farmerUserId.toLowerCase().includes(query) ||
        f.state.toLowerCase().includes(query) ||
        f.lga.toLowerCase().includes(query)
      );
    })
    .filter((f) => {
      if (mappingFilter === 'all') return true;
      const status = (f.mappingStatus ?? '').toLowerCase();
      if (mappingFilter === 'mapped') return status === 'mapped';
      return status !== 'mapped';
    });

  const displayFarmers = [...filteredFarmers].sort((first, second) => {
    if (dateFilter === 'none') return 0;
    const firstTime = first.dateAdded ? new Date(first.dateAdded).getTime() : 0;
    const secondTime = second.dateAdded ? new Date(second.dateAdded).getTime() : 0;
    return dateFilter === 'newest' ? secondTime - firstTime : firstTime - secondTime;
  });

  useEffect(() => {
    setPageNumber(1);
  }, [search, mappingFilter, dateFilter]);

  const formatDate = (dateString: string) => (dateString ? moment(dateString).format('DD MMM YYYY') : 'N/A');
  const getSerialNumber = (index: number) => (pageNumber - 1) * pageSize + index + 1;

  const farmersForAddFarm: Farmers[] = farmers.map((f) => ({
    id: f.id,
    farmerUserId: f.farmerUserId,
    fullName: f.fullName,
    state: f.state,
    lga: f.lga,
    cooperativeStatus: 'Linked',
    mappingStatus: f.mappingStatus,
    dateAdded: f.dateAdded,
    totalLinkedFarmers: 0,
    totalMappedFarms: 0,
    totalFarms: 0,
    totalFarmSizeHectares: 0,
  }));

  const getFarms = useCallback(async () => {
    if (!businessCode || !user?.id) return;
    setFarmsLoading(true);
    try {
      const response = await getAllFarmsByMembership({
        businessCode,
        userId: user.id,
      });

      if (Array.isArray(response.data)) {
        setFarms(response.data);
        return;
      }

      const nested = (response.data as { data?: FarmListItem[] } | null)?.data;
      if (Array.isArray(nested)) {
        setFarms(nested);
        return;
      }

      if (response.succeeded === false) {
        setFarms([]);
        toast.error(resolveApiMessage(response.message, 'Failed to load farms'));
        return;
      }

      setFarms([]);
    } catch (error) {
      console.error('Error fetching membership farms:', error);
      setFarms([]);
      toast.error(getApiErrorMessage(error, 'Failed to load farms'));
    } finally {
      setFarmsLoading(false);
    }
  }, [businessCode, user?.id]);

  useEffect(() => {
    if (activeTab === 'Farms') {
      void getFarms();
    }
  }, [activeTab, getFarms]);
  return (
    <div className="w-full">
      <div className="border-b border-[#e4e4e6] mb-4 px-4">
        <div className="flex gap-2 pt-2">
          <button
            type="button"
            onClick={() => setActiveTab('Farmers')}
            className={`px-4 py-2 text-[16px] leading-[21.12px] font-medium transition-colors ${activeTab === 'Farmers' ? 'text-[#059669] border-b-2 border-[#059669]' : 'text-[#989898]'}`}
          >
            Farmers
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('Farms')}
            className={`px-4 py-2 text-[16px] leading-[21.12px] font-medium transition-colors ${activeTab === 'Farms' ? 'text-[#059669] border-b-2 border-[#059669]' : 'text-[#989898]'}`}
          >
            Farms
          </button>
        </div>
      </div>

      <div className="p-4 flex flex-col lg:flex-row items-start lg:items-center gap-4 lg:gap-0 justify-between mb-4">
        <p className="text-[#686868] text-[16px] leading-[21.12px] font-medium text-left">
          {activeTab === 'Farmers' ? 'Manage all farmers that are linked to you' : 'Manage all farms linked to your membership'}
        </p>
        <div className="flex flex-col lg:flex-row items-start lg:items-center gap-4 w-full sm:w-[60%] justify-between lg:mb-0">
          {activeTab === 'Farmers' && (
            <>
              <div className="relative w-full">
                <div className="w-full bg-white border border-[#e4e4e6] rounded-[12px] px-[16px] py-[12px] shadow-[0px_1px_2px_0px_rgba(229,229,229,0.38)] flex items-center gap-[26px]">
                  <div className="flex flex-1 items-center gap-2">
                    <Search className="w-[14px] h-[14px] text-[#b9b9b9]" />
                    <input
                      type="text"
                      placeholder="Search"
                      className="text-[13px] text-[#b9b9b9] font-regular w-full outline-none"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                    />
                  </div>
                </div>
              </div>
              <div className="flex items-center w-full gap-2">
                <div className="relative w-full" ref={filterRef}>
                  <button
                    type="button"
                    onClick={() => setIsFilterOpen((prev) => !prev)}
                    className="bg-white px-[16px] py-[10px] w-full border justify-center border-[#e5e5e5] rounded-[16px] flex items-center gap-2 hover:bg-[#f1f1f3] transition-colors"
                  >
                    <Filter className="w-4 h-4 text-[#686868]" />
                    <span className="text-[#686868] text-[14px] font-medium">Filter</span>
                    <ChevronDown className="w-4 h-4 text-[#686868]" />
                  </button>
                  {isFilterOpen && (
                    <div className="absolute left-0 top-12 z-30 w-[250px] rounded-[12px] border border-[#e4e4e6] bg-white p-3 shadow-lg">
                      <p className="mb-2 text-[12px] font-medium text-[#686868]">Mapping status</p>
                      <div className="mb-3 space-y-1 text-[13px]">
                        <button
                          type="button"
                          onClick={() => setMappingFilter('all')}
                          className={`block w-full rounded-[8px] px-2 py-1.5 text-left ${mappingFilter === 'all' ? 'bg-[#ecfdf5] text-[#059669]' : 'text-[#1e1e1e] hover:bg-[#f7f7f7]'}`}
                        >
                          All
                        </button>
                        <button
                          type="button"
                          onClick={() => setMappingFilter('mapped')}
                          className={`block w-full rounded-[8px] px-2 py-1.5 text-left ${mappingFilter === 'mapped' ? 'bg-[#ecfdf5] text-[#059669]' : 'text-[#1e1e1e] hover:bg-[#f7f7f7]'}`}
                        >
                          Mapped
                        </button>
                        <button
                          type="button"
                          onClick={() => setMappingFilter('unmapped')}
                          className={`block w-full rounded-[8px] px-2 py-1.5 text-left ${mappingFilter === 'unmapped' ? 'bg-[#ecfdf5] text-[#059669]' : 'text-[#1e1e1e] hover:bg-[#f7f7f7]'}`}
                        >
                          Unmapped
                        </button>
                      </div>
                      <p className="mb-2 text-[12px] font-medium text-[#686868]">Date added</p>
                      <div className="space-y-1 text-[13px]">
                        <button
                          type="button"
                          onClick={() => setDateFilter('newest')}
                          className={`block w-full rounded-[8px] px-2 py-1.5 text-left ${dateFilter === 'newest' ? 'bg-[#ecfdf5] text-[#059669]' : 'text-[#1e1e1e] hover:bg-[#f7f7f7]'}`}
                        >
                          Newest first
                        </button>
                        <button
                          type="button"
                          onClick={() => setDateFilter('oldest')}
                          className={`block w-full rounded-[8px] px-2 py-1.5 text-left ${dateFilter === 'oldest' ? 'bg-[#ecfdf5] text-[#059669]' : 'text-[#1e1e1e] hover:bg-[#f7f7f7]'}`}
                        >
                          Oldest first
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setMappingFilter('all');
                            setDateFilter('none');
                          }}
                          className="mt-1 block w-full rounded-[8px] px-2 py-1.5 text-left text-[#686868] hover:bg-[#f7f7f7]"
                        >
                          Clear filters
                        </button>
                      </div>
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setIsBulkUploadOpen(true)}
                  className="bg-white px-[16px] py-[10px] w-full border border-[#e4e4e6] rounded-[16px] flex items-center gap-2 hover:bg-[#f1f1f3]"
                >
                  <Upload className="w-4 h-4 text-[#686868]" />
                  <span className="text-[#686868] text-[14px] font-medium">Bulk upload</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsDrawerOpen(true)}
                  className="bg-[#059669] justify-center px-[16px] py-[10px] w-full border border-white rounded-[16px] shadow-[0px_1px_2px_0px_rgba(12,156,111,0.48)] flex items-center gap-2 hover:bg-[#047857]"
                >
                  <img src={Plus_Icon} alt="Plus" className="w-4 h-4" />
                  <span className="text-white text-[14px] font-medium">Add farmer</span>
                </button>
              </div>
            </>
          )}
          {activeTab === 'Farms' && (
            <div className="flex flex-col sm:flex-row gap-3 w-full justify-end">
              <div className="relative w-full sm:w-[60%]">
                <div className="w-full bg-white border border-[#e4e4e6] rounded-[12px] px-[16px] py-[12px] shadow-[0px_1px_2px_0px_rgba(229,229,229,0.38)] flex items-center gap-[26px]">
                  <div className="flex flex-1 items-center gap-2">
                    <Search className="w-[14px] h-[14px] text-[#b9b9b9]" />
                    <input
                      type="text"
                      placeholder="Search"
                      className="text-[13px] text-[#b9b9b9] font-regular w-full outline-none"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                    />
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAddFarmDrawerOpen(true)}
                className="bg-[#059669] justify-center px-[16px] py-[10px] w-full sm:w-auto border border-white rounded-[16px] shadow-[0px_1px_2px_0px_rgba(12,156,111,0.48)] flex items-center gap-2 hover:bg-[#047857]"
              >
                <img src={Plus_Icon} alt="Plus" className="w-4 h-4" />
                <span className="text-white text-[14px] font-medium">Add farm</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {activeTab === 'Farmers' && (
        <div className="bg-white overflow-hidden px-4">
          <div className="hidden lg:block">
            <div className="bg-[#fafafa] border rounded-[12px] border-[#e4e4e6] grid grid-cols-8 items-center">
              <div className="px-4 py-[10px] text-left"><span className="text-[#686868] text-[13px]">S/n</span></div>
              <div className="px-4 py-[10px] text-left"><span className="text-[#686868] text-[13px]">Farmer ID</span></div>
              <div className="px-4 py-[10px] text-left"><span className="text-[#686868] text-[13px]">Full name</span></div>
              <div className="px-4 py-[10px] text-left"><span className="text-[#686868] text-[13px]">State</span></div>
              <div className="px-4 py-[10px] text-left"><span className="text-[#686868] text-[13px]">LGA</span></div>
              <div className="px-4 py-[10px] text-left"><span className="text-[#686868] text-[13px]">Mapping status</span></div>
              <div className="px-4 py-[10px] text-left"><span className="text-[#686868] text-[13px]">Date added</span></div>
              <div className="px-4 py-[10px] text-left"><span className="text-[#686868] text-[13px]">Action</span></div>
            </div>
            <div className="divide-y divide-[#efeff3]">
              {isLoading && (
                <div className="flex items-center justify-center py-12">
                  <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-[#059669]" />
                </div>
              )}
              {!isLoading && displayFarmers.length > 0 && displayFarmers.map((farmer, index) => (
                <div key={farmer.farmerUserId || index} className="grid grid-cols-8 items-center hover:bg-[#fafafa]">
                  <div className="px-4 py-[14px] text-left text-[#686868] text-[13px]">{getSerialNumber(index)}</div>
                  <div className="px-4 py-[14px] text-left text-[#686868] text-[13px] break-words">{farmer.farmerUserId || 'N/A'}</div>
                  <div className="px-4 py-[14px] text-left text-[#686868] text-[13px]">{farmer.fullName || 'N/A'}</div>
                  <div className="px-4 py-[14px] text-left text-[#686868] text-[13px]">{farmer.state || 'N/A'}</div>
                  <div className="px-4 py-[14px] text-left text-[#686868] text-[13px]">{farmer.lga || 'N/A'}</div>
                  <div className="px-4 py-[13px]">
                    <span className={`text-[13px] px-[12px] py-[2px] rounded-full ${farmer.mappingStatus === 'Mapped' ? 'text-[#2672DC] bg-[#E9F1FC]' : 'text-[#6A6A6A] bg-[#E9E9E9]'}`}>
                      {farmer.mappingStatus || 'N/A'}
                    </span>
                  </div>
                  <div className="px-4 py-[14px] text-left text-[#686868] text-[13px]">{formatDate(farmer.dateAdded)}</div>
                  <div className="px-4 py-[13px] relative" ref={dropdownIndex === index ? dropdownRef : null}>
                    <button
                      type="button"
                      onClick={() => setDropdownIndex(dropdownIndex === index ? null : index)}
                      className="bg-white border border-[#e8e8e8] rounded-[12px] px-3 py-[10px] hover:bg-[#f1f1f3]"
                    >
                      <MoreHorizontal className="w-[14px] h-[14px] text-[#686868]" />
                    </button>
                    {dropdownIndex === index && (
                      <div className="absolute right-4 top-12 z-20 bg-white border border-[#e4e4e6] rounded-[12px] shadow-lg overflow-hidden">
                        <button
                          type="button"
                          onClick={() => {
                            void navigate(`/membership/farmers/view-farmer/${farmer.farmerUserId}?Id=${farmer.id}`, { state: { activeTab: 'overview' } });
                            setDropdownIndex(null);
                          }}
                          className="block w-full text-left px-4 py-2 hover:bg-[#f1f1f3] text-[#686868] text-[13px]"
                        >
                          View Farmer
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            void navigate(`/membership/farmers/view-farmer/${farmer.farmerUserId}?Id=${farmer.id}`, { state: { activeTab: 'farms' } });
                            setDropdownIndex(null);
                          }}
                          className="block w-full text-left px-4 py-2 hover:bg-[#f1f1f3] text-[#686868] text-[13px]"
                        >
                          View Farms
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setIsAddFarmDrawerOpen(true);
                            setDropdownIndex(null);
                          }}
                          className="block w-full text-left px-4 py-2 hover:bg-[#f1f1f3] text-[#686868] text-[13px]"
                        >
                          Add Farm
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
              {!isLoading && displayFarmers.length === 0 && (
                <div className="p-8 text-center text-[#686868] text-[13px]">No farmers found</div>
              )}
            </div>
          </div>

          <div className="lg:hidden space-y-4 p-4">
            {isLoading && (
              <div className="p-8 text-center text-[#686868] text-[13px]">
                Loading...
              </div>
            )}
            {!isLoading && displayFarmers.length > 0 && (
              <>
                {displayFarmers.map((farmer, index) => (
                  <div
                    key={farmer.farmerUserId || index}
                    className="bg-white border border-[#e4e4e6] rounded-[12px] p-4"
                  >
                    <div className="flex items-center justify-between mb-4">
                      <span className="text-[#686868] text-[14px] font-medium">
                        #{getSerialNumber(index)}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          void navigate(`/membership/farmers/view-farmer/${farmer.farmerUserId}?Id=${farmer.id}`, { state: { activeTab: 'overview' } });
                        }}
                        className="bg-[#ffffff] rounded-[8px] px-[12px] py-[10px] border border-[#e4e4e6] transition-colors"
                      >
                        <Eye className="w-4 h-4 text-[#7A7A7A]" />
                      </button>
                    </div>

                    <div className="space-y-3">
                      <div className="flex items-center justify-between border-b border-[#efeff3] pb-2">
                        <span className="text-[#686868] text-[13px] font-regular">Farmer ID:</span>
                        <span className="text-[#686868] text-[13px] font-medium">{farmer.farmerUserId || 'N/A'}</span>
                      </div>

                      <div className="flex items-center justify-between border-b border-[#efeff3] pb-2">
                        <span className="text-[#686868] text-[13px] font-regular">Full name:</span>
                        <span className="text-[#686868] text-[13px] font-medium">{farmer.fullName || 'N/A'}</span>
                      </div>

                      <div className="flex items-center justify-between border-b border-[#efeff3] pb-2">
                        <span className="text-[#686868] text-[13px] font-regular">State:</span>
                        <span className="text-[#686868] text-[13px] font-medium">{farmer.state || 'N/A'}</span>
                      </div>

                      <div className="flex items-center justify-between border-b border-[#efeff3] pb-2">
                        <span className="text-[#686868] text-[13px] font-regular">LGA:</span>
                        <span className="text-[#686868] text-[13px] font-medium">{farmer.lga || 'N/A'}</span>
                      </div>

                      <div className="flex items-center justify-between border-b border-[#efeff3] pb-2">
                        <span className="text-[#686868] text-[13px] font-regular">Mapping status:</span>
                        <span className={`text-[13px] px-[12px] py-[2px] rounded-full ${farmer.mappingStatus === 'Mapped' ? 'text-[#2672DC] bg-[#E9F1FC]' : 'text-[#6A6A6A] bg-[#E9E9E9]'}`}>
                          {farmer.mappingStatus || 'N/A'}
                        </span>
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="text-[#686868] text-[13px] font-regular">Date added:</span>
                        <span className="text-[#686868] text-[13px] font-medium">
                          {formatDate(farmer.dateAdded)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </>
            )}
            {!isLoading && displayFarmers.length === 0 && (
              <div className="p-8 text-center text-[#686868] text-[13px]">
                No farmers found
              </div>
            )}
          </div>

          <TablePagination
            pageNumber={pageNumber}
            totalPages={totalPages}
            onPageChange={setPageNumber}
            variant="simple"
            className="my-8"
          />
        </div>
      )}
      {activeTab === 'Farms' && (
        <div className="bg-white overflow-hidden px-4">
          {/* Desktop table */}
          <div className="hidden lg:block">
            <div className="bg-[#fafafa] border-b border-[#e4e4e6] grid grid-cols-7 items-center rounded-[12px]">
              <div className="px-4 py-[10px] text-left">
                <span className="text-[#686868] text-[13px] font-regular">S/n</span>
              </div>
              <div className="px-4 py-[10px] text-left">
                <span className="text-[#686868] text-[13px] font-regular">Farm ID</span>
              </div>
              <div className="px-4 py-[10px] text-left">
                <span className="text-[#686868] text-[13px] font-regular">Land Size (ha)</span>
              </div>
              <div className="px-4 py-[10px] text-left">
                <span className="text-[#686868] text-[13px] font-regular">Documents</span>
              </div>
              <div className="px-4 py-[10px] text-left">
                <span className="text-[#686868] text-[13px] font-regular">Status</span>
              </div>
              <div className="px-4 py-[10px] text-left">
                <span className="text-[#686868] text-[13px] font-regular">Date Added</span>
              </div>
              <div className="px-4 py-[10px] text-left">
                <span className="text-[#686868] text-[13px] font-regular">Action</span>
              </div>
            </div>
            <div className="divide-y divide-[#efeff3]">
              {farmsLoading && (
                <div className="flex items-center justify-center py-12">
                  <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-[#059669]" />
                </div>
              )}
              {!farmsLoading && farms.length > 0 && farms.map((farm, index) => {
                const isMapped = (farm.mappingStatus ?? '').toLowerCase() === 'started';
                const farmId = farm.farmId ?? String(index + 1);
                return (
                  <div
                    key={farmId || index}
                    className="grid grid-cols-7 items-center hover:bg-[#fafafa] transition-colors"
                  >
                    <div className="px-4 py-[14px] text-left">
                      <span className="text-[#686868] text-[13px]">{index + 1}</span>
                    </div>
                    <div className="px-4 py-[14px] text-left">
                      <span className="text-[#686868] text-[13px]">{farmId}</span>
                    </div>
                    <div className="px-4 py-[14px] text-left">
                      <span className="text-[#686868] text-[13px] break-words">{farm.landSize ?? 'N/A'}</span>
                    </div>
                    <div className="px-4 py-[14px] text-left">
                      <span className="text-[#686868] text-[13px]">{farm.documentStatus ?? 'N/A'}</span>
                    </div>
                    <div className="px-4 py-[13px]">
                      <span className={`text-[13px] px-[12px] py-[2px] rounded-full ${isMapped ? 'text-[#2672DC] bg-[#E9F1FC]' : 'text-[#6A6A6A] bg-[#E9E9E9]'}`}>
                        {farm.mappingStatus ?? 'N/A'}
                      </span>
                    </div>
                    <div className="px-4 py-[14px] text-left">
                      <span className="text-[#686868] text-[13px]">{farm.dateAdded ?? 'N/A'}</span>
                    </div>
                    <div className="px-4 py-[13px] flex items-center relative" ref={farmDropdownIndex === index ? farmDropdownRef : null}>
                      <button
                        type="button"
                        onClick={() => setFarmDropdownIndex(farmDropdownIndex === index ? null : index)}
                        className="bg-white border border-[#e8e8e8] rounded-[12px] px-3 py-[10px] hover:bg-[#f1f1f3] transition-colors"
                        aria-label="Open farm actions"
                      >
                        <MoreHorizontal className="w-[14px] h-[14px] text-[#686868]" />
                      </button>
                      {farmDropdownIndex === index && (
                        <div className="absolute right-4 top-12 z-20 bg-white border border-[#e4e4e6] rounded-[12px] shadow-lg overflow-hidden">
                          <button
                            type="button"
                            onClick={() => {
                              void navigate(`/membership/farmers/farm/${farm.farmId}`);
                              setFarmDropdownIndex(null);
                            }}
                            className="block w-full text-left px-4 py-2 hover:bg-[#f1f1f3] text-[#686868] text-[13px]"
                          >
                            View Farm
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
              {!farmsLoading && farms.length === 0 && (
                <div className="p-8 text-center text-[#686868] text-[13px]">
                  No farms found. Add a farm to get started.
                </div>
              )}
            </div>
          </div>

          {/* Mobile cards */}
          <div className="lg:hidden p-4 space-y-4">
            {farmsLoading && (
              <div className="flex items-center justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-[#059669]" />
              </div>
            )}
            {!farmsLoading && farms.length > 0 && farms.map((farm, index) => {
              const isMapped = (farm.mappingStatus ?? '').toLowerCase() === 'started';
              const farmId = farm.farmId ?? String(index + 1);
              return (
                <div key={String(farmId)} className="bg-white border border-[#e4e4e6] rounded-[12px] p-4">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-[#686868] text-[14px] font-medium">#{index + 1}</span>
                    {farm.farmId ? (
                      <button
                        type="button"
                        onClick={() => void navigate(`/membership/farmers/farm/${farm.farmId}`)}
                        className="flex items-center gap-2 px-3 py-2 border border-[#e4e4e6] rounded-[8px] text-[#686868] text-[13px] hover:bg-[#f1f1f3]"
                      >
                        <Eye className="w-4 h-4" />
                        View
                      </button>
                    ) : (
                      <span className="flex items-center gap-2 px-3 py-2 border border-[#e4e4e6] rounded-[8px] text-[#989898] text-[13px] cursor-not-allowed" title="Farm unknown">
                        <Eye className="w-4 h-4" />
                        View
                      </span>
                    )}
                  </div>
                  <div className="space-y-2 border-t border-[#efeff3] pt-3">
                    <div className="flex justify-between text-[13px]">
                      <span className="text-[#686868]">Farm ID:</span>
                      <span className="text-[#1e1e1e] font-medium">{farmId}</span>
                    </div>
                    <div className="flex justify-between text-[13px]">
                      <span className="text-[#686868]">Land Size (ha):</span>
                      <span className="text-[#1e1e1e] font-medium">{farm.landSize ?? 'N/A'}</span>
                    </div>
                    <div className="flex justify-between text-[13px]">
                      <span className="text-[#686868]">Documents:</span>
                      <span className="text-[#1e1e1e] font-medium">{farm.documentStatus ?? 'N/A'}</span>
                    </div>
                    <div className="flex justify-between text-[13px]">
                      <span className="text-[#686868]">Status:</span>
                      <span className={`px-2 py-0.5 rounded-full text-[13px] ${isMapped ? 'text-[#2672DC] bg-[#E9F1FC]' : 'text-[#6A6A6A] bg-[#E9E9E9]'}`}>
                        {farm.mappingStatus ?? 'N/A'}
                      </span>
                    </div>
                    <div className="flex justify-between text-[13px]">
                      <span className="text-[#686868]">Date Added:</span>
                      <span className="text-[#1e1e1e] font-medium">{farm.dateAdded ?? 'N/A'}</span>
                    </div>
                  </div>
                </div>
              );
            })}
            {!farmsLoading && farms.length === 0 && (
              <div className="p-8 text-center text-[#686868] text-[13px]">
                No farms found. Add a farm to get started.
              </div>
            )}
          </div>
        </div>
      )}

      <AddFarmerDrawer
        isOpen={isDrawerOpen}
        onClose={() => {
          setIsDrawerOpen(false);
          void getFarmers();
        }}
        membershipId={user?.id}
      />

      {businessCode && (
        <BulkUploadModal
          isOpen={isBulkUploadOpen}
          onClose={() => setIsBulkUploadOpen(false)}
          onSuccess={() => void getFarmers()}
          businessCode={businessCode}
          useMembershipEndpoint
        />
      )}

      {businessCode && (
        <AddFarmDrawer
          isOpen={isAddFarmDrawerOpen}
          onClose={() => setIsAddFarmDrawerOpen(false)}
          businessCode={businessCode}
          userTypeProp={UserType.AGENT}
          farmers={farmersForAddFarm}
          onSuccess={() => {
            setIsAddFarmDrawerOpen(false);
            void getFarmers();
            void getFarms();
          }}
        />
      )}
    </div>
  );
};

export default MembershipFarmersList;
