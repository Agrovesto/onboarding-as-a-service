import { ChevronDown, MoreHorizontal, Filter, Search, Eye } from 'lucide-react';
import moment from 'moment';
import { useEffect, useState, useRef, useCallback, useMemo } from 'react';
import { useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';

import { Plus_Icon, Linked_Icon, Unlink_Icon } from '@/assets/images';
import AddFarmDrawer from '@/components/farm/AddFarmDrawer';
import AddFarmerDrawer from '@/components/farmer/AddFarmerDrawer';
import { agentManagementApis } from '@/services/agent';
import { Farmers, FarmersResponse, FarmListItem } from '@/services/agent/type';
import { selectUser } from '@/states/slices/authReducer';
import { selectBusinessCode } from '@/states/slices/businessReducer';
import { UserType } from '@/utils/functions/Enums';



interface FilterState {
  state: string;
  lga: string;
  cooperativeStatus: string;
  mappingStatus: string;
}

/** Farms tab only */
interface FarmTabFilterState {
  documentUploaded: '' | 'yes' | 'no';
  mappingBucket: '' | 'completed' | 'in_progress' | 'unmapped';
}

const EMPTY_FARM_TAB_FILTERS: FarmTabFilterState = {
  documentUploaded: '',
  mappingBucket: '',
};

const DOCUMENT_NOT_UPLOADED_HINTS = new Set([
  '',
  'n/a',
  'na',
  'none',
  'no',
  'not uploaded',
  'missing',
  'pending',
  'not started',
]);

function farmHasUploadedDocument(documentStatus: string | undefined): boolean {
  const d = (documentStatus ?? '').trim().toLowerCase();
  if (!d) return false;
  if (DOCUMENT_NOT_UPLOADED_HINTS.has(d)) return false;
  return true;
}

type FarmMappingBucket = 'completed' | 'in_progress' | 'unmapped';

function getFarmMappingBucket(mappingStatus: string | undefined): FarmMappingBucket {
  const s = (mappingStatus ?? '').trim().toLowerCase();
  if (s === 'completed' || s === 'mapped') return 'completed';
  if (s === 'started' || s === 'in progress' || s === 'in_capture' || s === 'in capture') {
    return 'in_progress';
  }
  return 'unmapped';
}

function getFarmMappingBadgeClass(bucket: FarmMappingBucket): string {
  if (bucket === 'completed') return 'text-[#16A34A] bg-[#E8F6ED]';
  if (bucket === 'in_progress') return 'text-[#2672DC] bg-[#E9F1FC]';
  return 'text-[#6A6A6A] bg-[#E9E9E9]';
}

function farmListRowKey(farm: FarmListItem, index: number): string {
  if (farm.farmId) return farm.farmId;
  const parts = [farm.farmerId, farm.farmerUserId, farm.dateAdded, farm.farmName].filter(
    (p): p is string => Boolean(p?.trim()),
  );
  return `farm-${[...parts.map(String), String(index)].join('|')}`;
}

function farmMatchesFarmTabFilters(
  farm: FarmListItem,
  farmFilters: FarmTabFilterState,
): boolean {
  if (farmFilters.documentUploaded === 'yes' && !farmHasUploadedDocument(farm.documentStatus)) {
    return false;
  }
  if (farmFilters.documentUploaded === 'no' && farmHasUploadedDocument(farm.documentStatus)) {
    return false;
  }
  if (!farmFilters.mappingBucket) return true;
  const bucket = getFarmMappingBucket(farm.mappingStatus);
  return bucket === farmFilters.mappingBucket;
}

function farmMatchesSearch(farm: FarmListItem, searchLower: string): boolean {
  const hay = [
    farm.farmId,
    farm.farmerId,
    farm.farmerUserId,
    farm.farmName,
    farm.location,
    farm.state,
    farm.lga,
    farm.documentStatus,
    farm.mappingStatus,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
  return hay.includes(searchLower);
}

const FarmersList = () => {
  const navigate = useNavigate();
  const businessCode = useSelector(selectBusinessCode);
  const user = useSelector(selectUser);
  const [farmers, setFarmers] = useState<Farmers[]>([]);
  const [allStates, setAllStates] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'Farmers' | 'Farms'>('Farmers');
  const [pageNumber, setPageNumber] = useState(1);
  const [pageSize] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [dropdownIndex, setDropdownIndex] = useState<number | null>(null);
  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const [farms, setFarms] = useState<FarmListItem[]>([]);
  const [farmsLoading, setFarmsLoading] = useState(false);
  const [farmDropdownIndex, setFarmDropdownIndex] = useState<number | null>(null);
  const farmDropdownRef = useRef<HTMLDivElement | null>(null);
  const filterRef = useRef<HTMLDivElement | null>(null);
  const [search, setSearch] = useState('');
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [filters, setFilters] = useState<FilterState>({
    state: '',
    lga: '',
    cooperativeStatus: '',
    mappingStatus: '',
  });

  const [farmTabFilters, setFarmTabFilters] = useState<FarmTabFilterState>(EMPTY_FARM_TAB_FILTERS);

  const [isAddFarmDrawerOpen, setIsAddFarmDrawerOpen] = useState(false);

  const filteredFarms = useMemo(() => {
    let list = farms.filter((farm) => farmMatchesFarmTabFilters(farm, farmTabFilters));
    const q = search.trim().toLowerCase();
    if (q) {
      list = list.filter((farm) => farmMatchesSearch(farm, q));
    }
    return list;
  }, [farms, farmTabFilters, search]);

  // Fetch farmers with server-side filtering
  const getFarmers = useCallback(async () => {
    setIsLoading(true);
    try {
      // If client-side filters (search or LGA) are active, fetch all pages
      const hasClientSideFilters = search.trim() || filters.lga;
      const fetchPageSize = hasClientSideFilters ? 1000 : pageSize;
      const fetchPageNumber = hasClientSideFilters ? 1 : pageNumber;

      const response: FarmersResponse = await agentManagementApis.farmersByAgent({
        pageSize: fetchPageSize,
        pageNumber: fetchPageNumber,
        userId: user?.id ?? '',
        businessCode: businessCode ?? '',
        startDate: '',
        endDate: '',
        state: filters.state || '',
        mappingStatus: filters.mappingStatus || '',
        cooperativeStatus: filters.cooperativeStatus || '',
      });

      let farmersData: Farmers[] = Array.isArray(response.data) ? response.data : [];

      // Apply client-side filters (LGA and search) since API doesn't support them
      if (filters.lga) {
        farmersData = farmersData.filter((farmer: Farmers) => farmer.lga === filters.lga);
      }

      // Apply search filter (client-side)
      if (search.trim()) {
        const searchLower = search.toLowerCase().trim();
        farmersData = farmersData.filter((farmer: Farmers) => {
          return (
            farmer.fullName.toLowerCase().includes(searchLower) ||
            farmer.farmerUserId.toLowerCase().includes(searchLower) ||
            farmer.state.toLowerCase().includes(searchLower) ||
            farmer.lga.toLowerCase().includes(searchLower)
          );
        });
      }

      // If client-side filters are active, paginate the filtered results
      if (hasClientSideFilters) {
        const total = farmersData.length;
        const totalPagesCount = Math.max(1, Math.ceil(total / pageSize));
        setTotalPages(totalPagesCount);

        // Apply pagination to filtered results
        const startIndex = (pageNumber - 1) * pageSize;
        const endIndex = startIndex + pageSize;
        farmersData = farmersData.slice(startIndex, endIndex);
      } else {
        // Use server pagination when no client-side filters
        setTotalPages(response.totalPages || 1);
      }

      setFarmers(farmersData);

      // Extract unique states for filter dropdown (only on first load or when needed)
      if (allStates.length === 0 && farmersData.length > 0) {
        const uniqueStates = Array.from(
          new Set(farmersData.map((f: Farmers) => f.state).filter((state): state is string => Boolean(state)))
        ).sort();
        setAllStates(uniqueStates);
      }
    } catch (error) {
      console.error('Error fetching farmers:', error);
    } finally {
      setIsLoading(false);
    }
  }, [search, filters.lga, filters.state, filters.mappingStatus, filters.cooperativeStatus, pageSize, pageNumber, user?.id, businessCode, allStates.length]);

  // Fetch all states for filter dropdown (one-time fetch)
  const fetchAllStates = useCallback(async () => {
    try {
      const response: FarmersResponse = await agentManagementApis.farmersByAgent({
        pageSize: 1000, // Fetch enough to get all states
        pageNumber: 1,
        userId: user?.id ?? '',
        businessCode: businessCode ?? '',
        startDate: '',
        endDate: '',
        state: '',
        mappingStatus: '',
        cooperativeStatus: '',
      });

      const farmersData: Farmers[] = Array.isArray(response.data) ? response.data : [];
      const uniqueStates = Array.from(
        new Set(farmersData.map((f: Farmers) => f.state).filter((state): state is string => Boolean(state)))
      ).sort();
      setAllStates(uniqueStates);
    } catch (error) {
      console.error('Error fetching states:', error);
    }
  }, [user?.id, businessCode]);

  // Handle search input (client-side only)
  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { value } = e.target;
    setSearch(value);
    // Page will reset in useEffect when search changes
  };

  // Handle filter change
  const handleFilterChange = (key: keyof FilterState, value: string) => {
    setFilters((prev) => {
      const newFilters = { ...prev, [key]: value };
      // Reset LGA when state changes
      if (key === 'state') {
        newFilters.lga = '';
      }
      return newFilters;
    });
    setPageNumber(1); // Reset to first page on filter change
  };

  const handleFarmTabFilterChange = (key: keyof FarmTabFilterState, value: string) => {
    setFarmTabFilters((prev) => ({ ...prev, [key]: value }));
  };

  // Get unique values for LGA filter options (client-side, from current farmers)
  const getUniqueLGAs = () => {
    if (!filters.state) return [];
    return Array.from(
      new Set(
        farmers
          .filter((f) => f.state === filters.state)
          .map((f) => f.lga)
          .filter(Boolean)
      )
    ).sort();
  };

  // Clear all filters (active tab + shared search)
  const clearFilters = () => {
    setFilters({
      state: '',
      lga: '',
      cooperativeStatus: '',
      mappingStatus: '',
    });
    setFarmTabFilters(EMPTY_FARM_TAB_FILTERS);
    setSearch('');
    setPageNumber(1);
  };

  const formatFarmDate = useCallback((dateString: string | undefined): string => {
    if (!dateString) return 'N/A';
    return moment(dateString).format('DD MMM YYYY');
  }, []);


  // get all farms by agent
  const getFarms = useCallback(async () => {
    setFarmsLoading(true);
    try {
      const response = await agentManagementApis.getAllFarmsByAgent({
        businessCode: businessCode ?? '',
        userId: user?.id,
      });
      const { data } = response;
      const list = Array.isArray(data) ? data : (data as { data?: FarmListItem[] }).data ?? [];
      setFarms(list);
    } catch (error) {
      console.error('Error fetching farms:', error);
      setFarms([]);
    } finally {
      setFarmsLoading(false);
    }
  }, [businessCode, user?.id]);

  // Fetch all states on mount (for filter dropdown)
  useEffect(() => {
    if (activeTab === 'Farmers' && businessCode && user?.id) {
      void fetchAllStates();
    }
  }, [activeTab, businessCode, fetchAllStates, user?.id]);

  // Reset to page 1 when client-side filters change
  useEffect(() => {
    if (search.trim() || filters.lga) {
      setPageNumber(1);
    }
  }, [search, filters.lga]);

  // Fetch farmers when filters, pagination, or dependencies change
  useEffect(() => {
    if (activeTab === 'Farmers' && businessCode && user?.id) {
      void getFarmers();
    }
    // Note: When search or filters.lga are active, we fetch all pages (1000) 
    // and apply client-side filtering + pagination
  }, [pageNumber, filters.state, filters.cooperativeStatus, filters.mappingStatus, filters.lga, search, activeTab, businessCode, user?.id, getFarmers]);

  // Fetch farms when Farms tab is active
  useEffect(() => {
    if (activeTab === 'Farms' && businessCode && user?.id) {
      void getFarms();
    }
  }, [activeTab, businessCode, user?.id, getFarms]);

  useEffect(() => {
    setIsFilterOpen(false);
  }, [activeTab]);

  // Close dropdowns when clicking outside
  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownIndex(null);
      }
      if (farmDropdownRef.current && !farmDropdownRef.current.contains(e.target as Node)) {
        setFarmDropdownIndex(null);
      }
      if (filterRef.current && !filterRef.current.contains(e.target as Node)) {
        setIsFilterOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const toggleDropdown = (index: number) => {
    setDropdownIndex((prev) => (prev === index ? null : index));
  };

  const handlePageChange = (page: number) => {
    if (page < 1 || page > totalPages) return;
    setPageNumber(page);
  };

  const handleDrawerClose = () => {
    setIsDrawerOpen(false);
    void getFarmers();
  };

  // Calculate serial number for current page
  const getSerialNumber = (index: number) => {
    return (pageNumber - 1) * pageSize + index + 1;
  };

  // Format date
  const formatDate = (dateString: string) => {
    return moment(dateString).format('MMM DD, YYYY');
  };

  // Check if farmer is linked to cooperative
  const isLinkedToCooperative = (farmer: Farmers) => {
    return farmer.cooperativeStatus === 'Linked';
  };

  // Check if farmer has mapping (placeholder - adjust based on actual data)
  const hasMapping = (farmer: Farmers) => {
    return farmer.mappingStatus === 'Mapped';
  };

  return (
    <div className="w-full">
      {/* Tabs */}
      <div className="border-b border-[#e4e4e6] mb-4 px-4">
        <div className="flex gap-2 pt-2">
          <button
            onClick={() => setActiveTab('Farmers')}
            className={`px-4 py-2 text-[16px] leading-[21.12px] font-medium transition-colors ${activeTab === 'Farmers'
              ? 'text-[#059669] border-b-2 border-[#059669]'
              : 'text-[#989898]'
              }`}
          >
            Farmers
          </button>
          <button
            onClick={() => setActiveTab('Farms')}
            className={`px-4 py-2 text-[16px] leading-[21.12px] font-medium transition-colors ${activeTab === 'Farms'
              ? 'text-[#059669] border-b-2 border-[#059669]'
              : 'text-[#989898]'
              }`}
          >
            Farms
          </button>
        </div>
      </div>

      {/* Header */}
      <div className="p-4 flex lg:flex-row flex-col items-start lg:items-center gap-4 lg:gap-0 justify-between mb-4">
        <p className="text-[#686868] text-[16px] leading-[21.12px] font-medium text-left">
          {activeTab === 'Farmers' ? 'Manage all farmers in your coverage area' : 'Manage all farms in your coverage area'}
        </p>
        <div className="flex  lg:flex-row flex-col items-start lg:items-center gap-4 w-full sm:w-[50%] justify-between lg:mb-0">
          {activeTab === 'Farmers' && (
            <div className="relative w-full">
              <button className="w-full bg-white border border-[#e4e4e6] rounded-[12px] px-[16px] py-[12px] shadow-[0px_1px_2px_0px_rgba(229,229,229,0.38)] flex items-center gap-[26px]">
                <div className="flex flex-1 items-center gap-2">
                  <Search className="w-[14px] h-[14px] text-[#b9b9b9]" />
                  <input type="text" placeholder="Search" className="text-[13px] text-[#b9b9b9] font-regular w-full outline-none" value={search} onChange={handleSearch} />
                </div>
              </button>
            </div>
          )}
          {activeTab === 'Farms' && (
            <div className="relative w-full">
              <button className="w-full bg-white border border-[#e4e4e6] rounded-[12px] px-[16px] py-[12px] shadow-[0px_1px_2px_0px_rgba(229,229,229,0.38)] flex items-center gap-[26px]">
                <div className="flex flex-1 items-center gap-2">
                  <Search className="w-[14px] h-[14px] text-[#b9b9b9]" />
                  <input type="text" placeholder="Search" className="text-[13px] text-[#b9b9b9] font-regular w-full outline-none" value={search} onChange={handleSearch} />
                </div>
              </button>
            </div>
          )}
          {/* Filter Button */}
          <div className="flex items-center w-full gap-2">
            {activeTab === 'Farmers' && (
              <div className="relative w-full" ref={filterRef}>
                <button
                  onClick={() => setIsFilterOpen(!isFilterOpen)}
                  className={`bg-white px-[16px] py-[10px] w-full  border justify-center border-[#e5e5e5] rounded-[16px]   flex items-center gap-2 hover:bg-[#f1f1f3] transition-colors ${Object.values(filters).some((v) => v) ? 'border-[#059669]' : ''
                    }`}
                >
                  <Filter className="w-4 h-4 text-[#686868]" />
                  <span className="text-[#686868] text-[14px] font-medium">Filter</span>
                  <ChevronDown className={`w-4 h-4 text-[#686868] transition-transform ${isFilterOpen ? 'rotate-180' : ''}`} />
                </button>

                {/* Filter Dropdown */}
                {isFilterOpen && (
                  <div className="absolute lg:right-0 right-auto mt-2 w-[320px] lg:w-64 bg-white border border-[#e4e4e6] rounded-[12px] shadow-lg p-4 z-50">
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <h3 className="text-[14px] font-medium text-[#686868]">Filters</h3>
                        <button
                          onClick={clearFilters}
                          className="text-[12px] text-[#059669] hover:underline"
                        >
                          Clear all
                        </button>
                      </div>

                      {/* State Filter */}
                      <div>
                        <label className="block text-[12px] text-[#686868] mb-1">State</label>
                        <select
                          value={filters.state}
                          onChange={(e) => handleFilterChange('state', e.target.value)}
                          className="w-full border border-[#e4e4e6] rounded-[8px] px-3 py-2 text-[13px] focus:outline-none focus:border-[#059669]"
                        >
                          <option value="">All States</option>
                          {allStates.map((state) => (
                            <option key={state} value={state}>
                              {state}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* LGA Filter */}
                      <div>
                        <label className="block text-[12px] text-[#686868] mb-1">LGA</label>
                        <select
                          value={filters.lga}
                          onChange={(e) => handleFilterChange('lga', e.target.value)}
                          disabled={!filters.state}
                          className="w-full border border-[#e4e4e6] rounded-[8px] px-3 py-2 text-[13px] focus:outline-none focus:border-[#059669] disabled:bg-[#f7f7f7] disabled:cursor-not-allowed"
                        >
                          <option value="">All LGAs</option>
                          {getUniqueLGAs().map((lga) => (
                            <option key={lga} value={lga}>
                              {lga}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Cooperative Status Filter */}
                      <div>
                        <label className="block text-[12px] text-[#686868] mb-1">Cooperative Status</label>
                        <select
                          value={filters.cooperativeStatus}
                          onChange={(e) => handleFilterChange('cooperativeStatus', e.target.value)}
                          className="w-full border border-[#e4e4e6] rounded-[8px] px-3 py-2 text-[13px] focus:outline-none focus:border-[#059669]"
                        >
                          <option value="">All</option>
                          <option value="Linked">Linked</option>
                          <option value="Not Linked">Not Linked</option>
                        </select>
                      </div>

                      {/* Mapping Status Filter */}
                      <div>
                        <label className="block text-[12px] text-[#686868] mb-1">Mapping Status</label>
                        <select
                          value={filters.mappingStatus}
                          onChange={(e) => handleFilterChange('mappingStatus', e.target.value)}
                          className="w-full border border-[#e4e4e6] rounded-[8px] px-3 py-2 text-[13px] focus:outline-none focus:border-[#059669]"
                        >
                          <option value="">All</option>
                          <option value="Mapped">Mapped</option>
                          <option value="Unmapped">Unmapped</option>
                        </select>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'Farms' && (
              <div className="relative w-full" ref={filterRef}>
                <button
                  onClick={() => setIsFilterOpen(!isFilterOpen)}
                  className={`bg-white px-[16px] py-[10px] w-full  border justify-center border-[#e5e5e5] rounded-[16px]   flex items-center gap-2 hover:bg-[#f1f1f3] transition-colors ${Object.values(farmTabFilters).some((v) => v) ? 'border-[#059669]' : ''
                    }`}
                >
                  <Filter className="w-4 h-4 text-[#686868]" />
                  <span className="text-[#686868] text-[14px] font-medium">Filter</span>
                  <ChevronDown className={`w-4 h-4 text-[#686868] transition-transform ${isFilterOpen ? 'rotate-180' : ''}`} />
                </button>

                {/* Filter Dropdown — farms use farm list fields only */}
                {isFilterOpen && (
                  <div className="absolute lg:right-0 right-auto mt-2 w-[320px] lg:w-64 bg-white border border-[#e4e4e6] rounded-[12px] shadow-lg p-4 z-50">
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <h3 className="text-[14px] font-medium text-[#686868]">Filters</h3>
                        <button
                          type="button"
                          onClick={clearFilters}
                          className="text-[12px] text-[#059669] hover:underline"
                        >
                          Clear all
                        </button>
                      </div>

                      <div>
                        <label className="block text-[12px] text-[#686868] mb-1">Documents uploaded</label>
                        <select
                          value={farmTabFilters.documentUploaded}
                          onChange={(e) =>
                            handleFarmTabFilterChange(
                              'documentUploaded',
                              e.target.value as FarmTabFilterState['documentUploaded'],
                            )
                          }
                          className="w-full border border-[#e4e4e6] rounded-[8px] px-3 py-2 text-[13px] focus:outline-none focus:border-[#059669]"
                        >
                          <option value="">All</option>
                          <option value="yes">Yes</option>
                          <option value="no">No</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-[12px] text-[#686868] mb-1">Mapping status</label>
                        <select
                          value={farmTabFilters.mappingBucket}
                          onChange={(e) =>
                            handleFarmTabFilterChange(
                              'mappingBucket',
                              e.target.value as FarmTabFilterState['mappingBucket'],
                            )
                          }
                          className="w-full border border-[#e4e4e6] rounded-[8px] px-3 py-2 text-[13px] focus:outline-none focus:border-[#059669]"
                        >
                          <option value="">All</option>
                          <option value="completed">Completed</option>
                          <option value="in_progress">In progress</option>
                          <option value="unmapped">Unmapped</option>
                        </select>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Add Farmer Button */}
            {activeTab === 'Farmers' && (
              <button
                onClick={() => setIsDrawerOpen(true)}
                className="bg-[#059669] justify-center px-[16px] py-[10px] w-full  border border-white rounded-[16px] shadow-[0px_1px_2px_0px_rgba(12,156,111,0.48),0px_0px_0px_1px_#10d194] flex items-center gap-2 hover:bg-[#047857] transition-colors"
              >
                <img src={Plus_Icon} alt="Plus Icon" className="w-4 h-4" />
                <span className="text-white text-[14px] font-medium">Add farmer</span>
              </button>
            )}

            {/* Add Farm Button */}

            {activeTab === 'Farms' && (
              <button
                onClick={() => setIsAddFarmDrawerOpen(true)}
                className="bg-[#059669] justify-center px-[16px] py-[10px] w-full  border border-white rounded-[16px] shadow-[0px_1px_2px_0px_rgba(12,156,111,0.48),0px_0px_0px_1px_#10d194] flex items-center gap-2 hover:bg-[#047857] transition-colors"
              >
                <img src={Plus_Icon} alt="Plus Icon" className="w-4 h-4" />
                <span className="text-white text-[14px] font-medium">Add farm</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Table */}
      {activeTab === 'Farmers' && (
        <div className="bg-white overflow-hidden px-4">
          {/* Desktop Table View */}
          <div className="hidden lg:block">
            {/* Table Header */}
            <div className="bg-[#fafafa] border rounded-[12px] border-[#e4e4e6] grid grid-cols-9 items-center">
              <div className="px-4 py-[10px] text-left">
                <span className="text-[#686868] text-[13px] font-regular">S/n</span>
              </div>
              <div className="px-4 py-[10px] text-left">
                <span className="text-[#686868] text-[13px] font-regular">Farmer ID</span>
              </div>
              <div className="px-4 py-[10px] text-left">
                <span className="text-[#686868] text-[13px] font-regular">Full name</span>
              </div>
              <div className="px-4 py-[10px] text-left">
                <span className="text-[#686868] text-[13px] font-regular">State</span>
              </div>
              <div className="px-4 py-[10px] text-left">
                <span className="text-[#686868] text-[13px] font-regular">LGA</span>
              </div>
              <div className="px-4 py-[10px] text-left">
                <span className="text-[#686868] text-[13px] font-regular">Cooperative status</span>
              </div>
              <div className="px-4 py-[10px] text-left">
                <span className="text-[#686868] text-[13px] font-regular">Mapping status</span>
              </div>
              <div className="px-4 py-[10px] text-left">
                <span className="text-[#686868] text-[13px] font-regular">Date added</span>
              </div>
              <div className="px-4 py-[10px] text-left">
                <span className="text-[#686868] text-[13px] font-regular">Action</span>
              </div>
            </div>

            {/* Table Body */}
            <div className="divide-y divide-[#efeff3]">
              {isLoading && (
                <div className="flex items-center justify-center py-12">
                  <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-[#059669]"></div>
                </div>
              )}
              {!isLoading && farmers.length > 0 && (
                <>
                  {farmers.map((farmer, index) => {
                    const isLinked = isLinkedToCooperative(farmer);
                    const isMapped = hasMapping(farmer);

                    return (
                      <div
                        key={farmer.farmerUserId || index}
                        className="grid grid-cols-9 items-center hover:bg-[#fafafa] transition-colors"
                      >
                        {/* S/n */}
                        <div className="px-4 py-[14px] text-left">
                          <span className="text-[#686868] text-[13px]">{getSerialNumber(index)}</span>
                        </div>

                        {/* Farmer ID */}
                        <div className="px-4 py-[14px] text-left">
                          <span className="text-[#686868] text-[13px] break-words">
                            {farmer.farmerUserId || 'N/A'}
                          </span>
                        </div>

                        {/* Full name */}
                        <div className="px-4 py-[14px] text-left">
                          <span className="text-[#686868] text-[13px]">{farmer.fullName || 'N/A'}</span>
                        </div>

                        {/* State */}
                        <div className="px-4 py-[14px] text-left">
                          <span className="text-[#686868] text-[13px]">{farmer.state || 'N/A'}</span>
                        </div>

                        {/* LGA */}
                        <div className="px-4 py-[14px] text-left">
                          <span className="text-[#686868] text-[13px]">{farmer.lga || 'N/A'}</span>
                        </div>

                        {/* Cooperative status */}
                        <div className="px-4 py-[14px] flex items-center justify-left">
                          <div className="bg-white border border-[#efeff3] rounded-[40px] px-2 py-[2px] flex items-center gap-1">
                            <img
                              src={isLinked ? Linked_Icon : Unlink_Icon}
                              alt={isLinked ? 'Linked' : 'Not linked'}
                              className="w-[15px] h-[15px]"
                            />
                            <span className="text-[#6a6a6a] text-[13px]">
                              {isLinked ? 'Linked' : 'Not linked'}
                            </span>
                          </div>
                        </div>

                        {/* Mapping status */}
                        <div className="px-4 py-[13px] flex items-center justify-left">
                          <span className={`text-[#6a6a6a] text-[13px] px-[12px] py-[2px] rounded-full ${isMapped ? 'text-[#2672DC] bg-[#E9F1FC]' : 'text-[#6A6A6A] bg-[#E9E9E9]'}`}>
                            {isMapped ? 'Mapped' : 'Unmapped'}
                          </span>
                        </div>

                        {/* Date added */}
                        <div className="px-4 py-[14px] text-left">
                          <span className="text-[#686868] text-[13px]">
                            {farmer.dateAdded ? formatDate(farmer.dateAdded) : 'N/A'}
                          </span>
                        </div>

                        {/* Action */}
                        <div className="px-4 py-[13px] flex items-center justify-left relative">
                          <button
                            onClick={() => toggleDropdown(index)}
                            className="bg-white border border-[#e8e8e8] rounded-[12px] px-3 py-[10px] hover:bg-[#f1f1f3] transition-colors"
                          >
                            <MoreHorizontal className="w-[14px] h-[14px] text-[#686868]" />
                          </button>

                          {dropdownIndex === index && (
                            <div
                              ref={dropdownRef}
                              className="absolute right-4 top-12 z-20 bg-white border border-[#e4e4e6] rounded-[12px] shadow-lg overflow-hidden"
                            >
                              <button onClick={() => { void navigate(`/agent/farmers/view-farmer/${farmer.farmerUserId}?Id=${farmer.id}`, { state: { activeTab: 'overview' } }); setDropdownIndex(null); }} className="block w-full text-left px-4 py-2 hover:bg-[#f1f1f3] text-[#686868] text-[13px]" >
                                View Farmer
                              </button>
                              <button onClick={() => { void navigate(`/agent/farmers/view-farmer/${farmer.farmerUserId}?Id=${farmer.id}`, { state: { activeTab: 'farms' } }); setDropdownIndex(null); }} className="block w-full text-left px-4 py-2 hover:bg-[#f1f1f3] text-[#686868] text-[13px]">
                                View Farm
                              </button>
                              {!isLinked && (
                                <button className="w-full text-left px-4 py-2 hover:bg-[#f1f1f3] text-[#686868] text-[13px]">
                                  Assign to Cooperative
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </>
              )}
              {!isLoading && farmers.length === 0 && (
                <div className="p-8 text-center text-[#686868] text-[13px]">
                  No farmers found
                </div>
              )}
            </div>
          </div>

          {/* Mobile Card View */}
          <div className="lg:hidden space-y-4 p-4">
            {isLoading && (
              <div className="p-8 text-center text-[#686868] text-[13px]">
                Loading...
              </div>
            )}
            {!isLoading && farmers.length > 0 && (
              <>
                {farmers.map((farmer, index) => {
                  const isLinked = isLinkedToCooperative(farmer);
                  const isMapped = hasMapping(farmer);

                  return (
                    <div
                      key={farmer.farmerUserId || index}
                      className="bg-white border border-[#e4e4e6] rounded-[12px] p-4"
                    >
                      {/* Card Header */}
                      <div className="flex items-center justify-between mb-4">
                        <span className="text-[#686868] text-[14px] font-medium">
                          #{getSerialNumber(index)}
                        </span>
                        <Link to={`/agent/farmers/view-farmer/${farmer.farmerUserId}`}>
                          <div className="bg-[#ffffff] rounded-[8px] px-[12px] py-[10px] border border-[#e4e4e6] transition-colors">
                            <Eye className="w-4 h-4 text-[#7A7A7A]" />
                          </div>
                        </Link>
                      </div>

                      {/* Card Content */}
                      <div className="space-y-3">
                        {/* Farmer ID */}
                        <div className="flex items-center justify-between border-b border-[#efeff3] pb-2">
                          <span className="text-[#686868] text-[13px] font-regular">Farmer ID:</span>
                          <span className="text-[#686868] text-[13px] font-medium">{farmer.farmerUserId || 'N/A'}</span>
                        </div>

                        {/* Full name */}
                        <div className="flex items-center justify-between border-b border-[#efeff3] pb-2">
                          <span className="text-[#686868] text-[13px] font-regular">Full name:</span>
                          <span className="text-[#686868] text-[13px] font-medium">{farmer.fullName || 'N/A'}</span>
                        </div>

                        {/* State */}
                        <div className="flex items-center justify-between border-b border-[#efeff3] pb-2">
                          <span className="text-[#686868] text-[13px] font-regular">State:</span>
                          <span className="text-[#686868] text-[13px] font-medium">{farmer.state || 'N/A'}</span>
                        </div>

                        {/* LGA */}
                        <div className="flex items-center justify-between border-b border-[#efeff3] pb-2">
                          <span className="text-[#686868] text-[13px] font-regular">LGA:</span>
                          <span className="text-[#686868] text-[13px] font-medium">{farmer.lga || 'N/A'}</span>
                        </div>

                        {/* Membership status */}
                        <div className="flex items-center justify-between border-b border-[#efeff3] pb-2">
                          <span className="text-[#686868] text-[13px] font-regular">Membership status:</span>
                          <div className="bg-white border border-[#efeff3] rounded-[40px] px-2 py-[2px] flex items-center gap-1">
                            <img
                              src={isLinked ? Linked_Icon : Unlink_Icon}
                              alt={isLinked ? 'Linked' : 'Not linked'}
                              className="w-[15px] h-[15px]"
                            />
                            <span className="text-[#6a6a6a] text-[13px]">
                              {isLinked ? 'Linked' : 'Not linked'}
                            </span>
                          </div>
                        </div>

                        {/* Mapping status */}
                        <div className="flex items-center justify-between border-b border-[#efeff3] pb-2">
                          <span className="text-[#686868] text-[13px] font-regular">Mapping status:</span>
                          <span className={`text-[13px] px-[12px] py-[2px] rounded-full ${isMapped ? 'text-[#2672DC] bg-[#E9F1FC]' : 'text-[#6A6A6A] bg-[#E9E9E9]'}`}>
                            {isMapped ? 'Mapped' : 'Unmapped'}
                          </span>
                        </div>

                        {/* Date added */}
                        <div className="flex items-center justify-between">
                          <span className="text-[#686868] text-[13px] font-regular">Date added:</span>
                          <span className="text-[#686868] text-[13px] font-medium">
                            {farmer.dateAdded ? formatDate(farmer.dateAdded) : 'N/A'}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </>
            )}
            {!isLoading && farmers.length === 0 && (
              <div className="p-8 text-center text-[#686868] text-[13px]">
                No farmers found
              </div>
            )}
          </div>

          {/* Pagination */}
          {totalPages > 0 && (
            <div className="flex items-center justify-center gap-2 my-8">
              <button
                onClick={() => handlePageChange(pageNumber - 1)}
                disabled={pageNumber === 1}
                className={`px-3 py-[10px] rounded-[12px] border border-[#e8e8e8] text-[13px] ${pageNumber === 1
                  ? 'bg-[#f7f7f7] text-[#989898] cursor-not-allowed'
                  : 'bg-white text-[#989898] hover:bg-[#f1f1f3]'
                  }`}
              >
                Prev
              </button>

              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                const page = i + 1;
                const isActive = page === pageNumber;
                return (
                  <button
                    key={page}
                    onClick={() => handlePageChange(page)}
                    className={`w-9 h-[36px] rounded-[12px] text-[13px] ${isActive
                      ? 'bg-[#059669] text-white shadow-[0px_1px_2px_0px_rgba(16,24,40,0.05)]'
                      : 'bg-white text-[#989898] hover:bg-[#f1f1f3]'
                      }`}
                  >
                    {page}
                  </button>
                );
              })}

              <button
                onClick={() => handlePageChange(pageNumber + 1)}
                disabled={pageNumber >= totalPages}
                className={`px-3 py-[10px] rounded-[12px] text-[13px] ${pageNumber >= totalPages
                  ? 'bg-[#f7f7f7] text-[#989898] cursor-not-allowed'
                  : 'bg-[#059669] text-white hover:bg-[#047857]'
                  }`}
              >
                Next
              </button>
            </div>
          )}

        </div>
      )}

      {/* Farms Tab Content */}
      {activeTab === 'Farms' && (
        <div className="bg-white overflow-hidden px-4">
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
              {!farmsLoading && filteredFarms.length > 0 && filteredFarms.map((farm, index) => {
                const mappingBucket = getFarmMappingBucket(farm.mappingStatus);
                const mappingBadgeClass = getFarmMappingBadgeClass(mappingBucket);
                const farmId = farm.farmId ?? String(index + 1);
                return (
                  <div
                    key={farmListRowKey(farm, index)}
                    className="grid grid-cols-7 items-center hover:bg-[#fafafa] transition-colors"
                  >
                    <div className="px-4 py-[14px] text-left">
                      <span className="text-[#686868] text-[13px]">{index + 1}</span>
                    </div>
                    <div className="px-4 py-[14px] text-left">
                      <span className="text-[#686868] text-[13px]">{farmId}</span>
                    </div>
                    <div className="px-4 py-[14px] text-left">
                      <span className="text-[#686868] text-[13px]">{farm.landSize ?? 'N/A'}</span>
                    </div>
                    <div className="px-4 py-[14px] text-left">
                      <span className="text-[#686868] text-[13px]">{farm.documentStatus ?? 'N/A'}</span>
                    </div>
                    <div className="px-4 py-[13px]">
                      <span className={`text-[13px] px-[12px] py-[2px] rounded-full ${mappingBadgeClass}`}>
                        {farm.mappingStatus ?? 'N/A'}
                      </span>
                    </div>
                    <div className="px-4 py-[14px] text-left">
                      <span className="text-[#686868] text-[13px]">{formatFarmDate(farm.dateAdded)}</span>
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
                          {farm.farmId ? (
                            <Link
                              to={`/agent/farmers/farm/${farm.farmId}`}
                              className="block w-full text-left px-4 py-2 hover:bg-[#f1f1f3] text-[#686868] text-[13px]"
                              onClick={() => setFarmDropdownIndex(null)}
                            >
                              View Farm
                            </Link>
                          ) : (
                            <span className="block px-4 py-2 text-[#989898] text-[13px] cursor-not-allowed" title="Farmer unknown">
                              View Farm
                            </span>
                          )}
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
              {!farmsLoading && farms.length > 0 && filteredFarms.length === 0 && (
                <div className="p-8 text-center text-[#686868] text-[13px]">
                  No farms match your search or filters. Try adjusting or clear filters.
                </div>
              )}
            </div>
          </div>

          <div className="lg:hidden p-4 space-y-4">
            {farmsLoading && (
              <div className="flex items-center justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-[#059669]" />
              </div>
            )}
            {!farmsLoading && filteredFarms.length > 0 && filteredFarms.map((farm, index) => {
              const mappingBucket = getFarmMappingBucket(farm.mappingStatus);
              const mappingBadgeClass = getFarmMappingBadgeClass(mappingBucket);
              const farmId = farm.farmId ?? String(index + 1);
              return (
                <div key={farmListRowKey(farm, index)} className="bg-white border border-[#e4e4e6] rounded-[12px] p-4">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-[#686868] text-[14px] font-medium">#{index + 1}</span>
                    {farm.farmId ? (
                      <Link
                        to={`/agent/farmers/farm/${farm.farmId}`}
                        className="flex items-center gap-2 px-3 py-2 border border-[#e4e4e6] rounded-[8px] text-[#686868] text-[13px] hover:bg-[#f1f1f3]"
                      >
                        <Eye className="w-4 h-4" />
                        View
                      </Link>
                    ) : (
                      <span className="flex items-center gap-2 px-3 py-2 border border-[#e4e4e6] rounded-[8px] text-[#989898] text-[13px] cursor-not-allowed" title="Farmer unknown">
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
                      <span className={`px-2 py-0.5 rounded-full text-[13px] ${mappingBadgeClass}`}>
                        {farm.mappingStatus ?? 'N/A'}
                      </span>
                    </div>
                    <div className="flex justify-between text-[13px]">
                      <span className="text-[#686868]">Date Added:</span>
                      <span className="text-[#1e1e1e] font-medium">{formatFarmDate(farm.dateAdded)}</span>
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
            {!farmsLoading && farms.length > 0 && filteredFarms.length === 0 && (
              <div className="p-8 text-center text-[#686868] text-[13px]">
                No farms match your search or filters. Try adjusting or clear filters.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Add Farmer Drawer */}
      <AddFarmerDrawer isOpen={isDrawerOpen} onClose={handleDrawerClose} />

      {/* Add Farm Drawer (Farms tab: farmer dropdown inside form) */}
      {businessCode && (
        <AddFarmDrawer
          isOpen={isAddFarmDrawerOpen}
          onClose={() => setIsAddFarmDrawerOpen(false)}
          businessCode={businessCode}
          userTypeProp={UserType.AGENT}
          farmers={farmers}
          onSuccess={() => {
            setIsAddFarmDrawerOpen(false);
            void getFarms();
          }}
        />
      )}
    </div>
  );
};

export default FarmersList;
