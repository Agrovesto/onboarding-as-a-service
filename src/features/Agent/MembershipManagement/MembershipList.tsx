import { Search, Filter, Eye, ChevronDown } from 'lucide-react';
import moment from 'moment';
import { useEffect, useState, useRef, useCallback } from 'react';
import toast from 'react-hot-toast';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';

import AddMembershipDrawer from './AddMembershipDrawer';

import { Plus_Icon } from '@/assets/images';
import { getMemberships } from '@/services/agent';
import { Membership } from '@/services/agent/type';
import { selectBusinessCode } from '@/states/slices/businessReducer';

interface FilterState {
  type: string;
  status: string;
}

const MembershipList = () => {
  const navigate = useNavigate();
  const businessCode = useSelector(selectBusinessCode);
  const [memberships, setMemberships] = useState<Membership[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const filterRef = useRef<HTMLDivElement | null>(null);
  const [filters, setFilters] = useState<FilterState>({
    type: '',
    status: '',
  });

  // Fetch memberships
  const fetchMemberships = useCallback(async () => {
    if (!businessCode) return;

    setIsLoading(true);
    try {
      const response = await getMemberships({ businessCode });
      let membershipsData = Array.isArray(response.data) ? response.data : [];

      // Apply client-side filters
      if (filters.type) {
        membershipsData = membershipsData.filter(
          (m) => m.membershipType.toLowerCase() === filters.type.toLowerCase()
        );
      }

      if (filters.status) {
        // Filter by status - currently all memberships are shown as Active
        // If status filtering is needed in the future, implement based on actual API response
        // For now, if status is not 'Active', filter out all (empty result)
        if (filters.status !== 'Active') {
          membershipsData = [];
        }
      }

      // Apply search filter
      if (search.trim()) {
        const searchLower = search.toLowerCase().trim();
        membershipsData = membershipsData.filter((m) => {
          return (
            m.name.toLowerCase().includes(searchLower) ||
            m.membershipType.toLowerCase().includes(searchLower) ||
            m.location.toLowerCase().includes(searchLower)
          );
        });
      }

      setMemberships(membershipsData);
    } catch (error) {
      console.error('Error fetching memberships:', error);
      toast.error('Failed to load memberships');
    } finally {
      setIsLoading(false);
    }
  }, [businessCode, filters, search]);

  useEffect(() => {
    void fetchMemberships();
  }, [fetchMemberships]);

  // Close filter dropdown when clicking outside
  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (filterRef.current && !filterRef.current.contains(e.target as Node)) {
        setIsFilterOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const handleFilterChange = (key: keyof FilterState, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const clearFilters = () => {
    setFilters({ type: '', status: '' });
    setSearch('');
  };

  const formatDate = (dateString: string) => {
    return moment(dateString).format('DD MMM YYYY');
  };

  const handleViewMembership = (membershipId: string, id: number) => {
    void navigate(`/agent/membership/${membershipId}?Id=${id}`);
  };

  // Get unique membership types for filter
  const getUniqueTypes = () => {
    const types = new Set<string>();
    memberships.forEach((m) => {
      if (m.membershipType) {
        types.add(m.membershipType);
      }
    });
    return Array.from(types).sort();
  };

  return (
    <div className="w-full">

      {/* Action Bar */}
      <div className="p-4 flex lg:flex-row flex-col items-start lg:items-center gap-4 lg:gap-0 justify-between mb-4">
        <p className="text-[#686868] text-[16px] leading-[21.12px] font-medium text-left">
          Manage and monitor all registered memberships and their farmers.
        </p>
        <div className="flex  lg:flex-row flex-col items-start lg:items-center gap-4 w-full sm:w-[50%] justify-between lg:mb-0">
          <div className="relative w-full">
            <button className="w-full bg-white border border-[#e4e4e6] rounded-[12px] px-[16px] py-[12px] shadow-[0px_1px_2px_0px_rgba(229,229,229,0.38)] flex items-center gap-[26px]">
              <div className="flex flex-1 items-center gap-2">
                <Search className="w-[14px] h-[14px] text-[#b9b9b9]" />
                <input type="text" placeholder="Search" className="text-[13px] text-[#b9b9b9] font-regular w-full outline-none" value={search} onChange={(e) => setSearch(e.target.value)} />
              </div>
            </button>

          </div>

          <div className="flex items-center w-full gap-2">
            {/* Filter Button */}
            <div className="relative" ref={filterRef}>
              <button
                onClick={() => setIsFilterOpen(!isFilterOpen)}
                className={`bg-white px-[16px] py-[10px] w-full  border justify-center border-[#e5e5e5] rounded-[16px]   flex items-center gap-2 hover:bg-[#f1f1f3] transition-colors ${Object.values(filters).some((v) => v) ? 'border-[#059669]' : ''
                  }`}
              >
                <Filter className="w-4 h-4 text-[#686868]" />
                <span className="text-[#686868] text-[14px] font-medium">Filter</span>
                <ChevronDown className={`w-4 h-4 transition-transform ${isFilterOpen ? 'rotate-180' : ''}`} />
              </button>

              {/* Filter Dropdown */}
              {isFilterOpen && (
                <div className="absolute right-0 mt-2 w-64 bg-white border border-[#e4e4e6] rounded-[12px] shadow-lg z-10 p-4">
                  <div className="space-y-4">
                    {/* Type Filter */}
                    <div>
                      <label className="block text-[#686868] text-[13px] font-medium mb-2">Type</label>
                      <select
                        value={filters.type}
                        onChange={(e) => handleFilterChange('type', e.target.value)}
                        className="w-full px-3 py-2 border border-[#e4e4e6] rounded-[8px] text-[13px] text-[#1e1e1e] focus:outline-none focus:ring-2 focus:ring-[#059669]"
                      >
                        <option value="">All Types</option>
                        {getUniqueTypes().map((type) => (
                          <option key={type} value={type}>
                            {type}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Status Filter */}
                    <div>
                      <label className="block text-[#686868] text-[13px] font-medium mb-2">Status</label>
                      <select
                        value={filters.status}
                        onChange={(e) => handleFilterChange('status', e.target.value)}
                        className="w-full px-3 py-2 border border-[#e4e4e6] rounded-[8px] text-[13px] text-[#1e1e1e] focus:outline-none focus:ring-2 focus:ring-[#059669]"
                      >
                        <option value="">All Status</option>
                        <option value="Active">Active</option>
                        <option value="Inactive">Inactive</option>
                      </select>
                    </div>

                    {/* Clear Filters */}
                    {(filters.type || filters.status) && (
                      <button
                        onClick={clearFilters}
                        className="w-full px-3 py-2 text-[#059669] text-[13px] font-medium hover:bg-[#f0fdf4] rounded-[8px] transition-colors"
                      >
                        Clear Filters
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Add Membership Button */}
            <button
              onClick={() => setIsDrawerOpen(true)}
              className="bg-[#059669] justify-center px-[16px] py-[10px] w-full  border border-white rounded-[16px] shadow-[0px_1px_2px_0px_rgba(12,156,111,0.48),0px_0px_0px_1px_#10d194] flex items-center gap-2 hover:bg-[#047857] transition-colors"
            >
              <img src={Plus_Icon} alt="Plus Icon" className="w-4 h-4" />
              <span className="text-white text-[14px] font-medium">Add Membership</span>
            </button>
          </div>
        </div>
      </div>

      {/* Table */}
      {isLoading && (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-[#059669]"></div>
        </div>
      )}
      {!isLoading && memberships.length === 0 && (
        <div className="bg-white border border-[#e4e4e6] rounded-[16px] p-12 text-center">
          <p className="text-[#686868] text-[14px]">No memberships found</p>
        </div>
      )}
      {!isLoading && memberships.length > 0 && (
        <div className="bg-white overflow-hidden px-4">
          {/* Desktop Table View */}
          <div className="hidden lg:block">
            {/* Table Header */}
            <div className="bg-[#fafafa] border rounded-[12px] border-[#e4e4e6] grid grid-cols-8 items-center">
              <div className="px-4 py-[10px] text-left">
                <span className="text-[#686868] text-[13px] font-regular">S/n</span>
              </div>
              <div className="px-4 py-[10px] text-left">
                <span className="text-[#686868] text-[13px] font-regular">Membership Name</span>
              </div>
              <div className="px-4 py-[10px] text-left">
                <span className="text-[#686868] text-[13px] font-regular">Type</span>
              </div>
              <div className="px-4 py-[10px] text-left">
                <span className="text-[#686868] text-[13px] font-regular">Level</span>
              </div>
              <div className="px-4 py-[10px] text-left">
                <span className="text-[#686868] text-[13px] font-regular">Farmers</span>
              </div>
              <div className="px-4 py-[10px] text-left">
                <span className="text-[#686868] text-[13px] font-regular">Status</span>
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
              {memberships.map((membership, index) => (
                <div
                  key={membership.id}
                  className="grid grid-cols-8 items-center hover:bg-[#fafafa] transition-colors"
                >
                  {/* S/n */}
                  <div className="px-4 py-[14px] text-left">
                    <span className="text-[#686868] text-[13px]">{index + 1}</span>
                  </div>

                  {/* Membership Name */}
                  <div className="px-4 py-[14px] text-left">
                    <span className="text-[#686868] text-[13px]">{membership.name}</span>
                  </div>

                  {/* Type */}
                  <div className="px-4 py-[14px] text-left">
                    <span className="text-[#686868] text-[13px]">{membership.membershipType || 'N/A'}</span>
                  </div>

                  {/* Level */}
                  <div className="px-4 py-[14px] text-left">
                    <span className="text-[#686868] text-[13px]">{membership.tier || 'N/A'}</span>
                  </div>

                  {/* Farmers */}
                  <div className="px-4 py-[14px] text-left">
                    <span className="text-[#686868] text-[13px]">{membership.totalFarmers || 0}</span>
                  </div>

                  {/* Status */}
                  <div className="px-4 py-[13px] flex items-center justify-left">
                    <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-[#f0fdf4] text-[#059669] text-[12px] font-medium">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#059669]"></span>
                      Active
                    </span>
                  </div>

                  {/* Date added */}
                  <div className="px-4 py-[14px] text-left">
                    <span className="text-[#686868] text-[13px]">
                      {membership.onBoardedOn ? formatDate(membership.onBoardedOn) : 'N/A'}
                    </span>
                  </div>

                  {/* Action */}
                  <div className="px-4 py-[13px] flex items-center justify-left">
                    <button
                      onClick={() => handleViewMembership(membership.userId, membership.id)}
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
            {memberships.map((membership, index) => (
              <div
                key={membership.id}
                className="bg-white border border-[#e4e4e6] rounded-[12px] p-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[#686868] text-[13px]">S/n</span>
                    <span className="text-[#1e1e1e] text-[13px] font-medium">{index + 1}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#686868] text-[13px]">Membership Name</span>
                    <span className="text-[#1e1e1e] text-[13px] font-medium">{membership.name}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#686868] text-[13px]">Type</span>
                    <span className="text-[#686868] text-[13px]">{membership.membershipType || 'N/A'}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#686868] text-[13px]">Level</span>
                    <span className="text-[#686868] text-[13px]">{membership.tier || 'N/A'}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#686868] text-[13px]">Farmers</span>
                    <span className="text-[#686868] text-[13px]">{membership.totalFarmers || 0}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#686868] text-[13px]">Status</span>
                    <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-[#f0fdf4] text-[#059669] text-[12px] font-medium">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#059669]"></span>
                      Active
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#686868] text-[13px]">Date added</span>
                    <span className="text-[#686868] text-[13px]">
                      {membership.onBoardedOn ? formatDate(membership.onBoardedOn) : 'N/A'}
                    </span>
                  </div>
                  <div className="flex items-center justify-end pt-2">
                    <button
                      onClick={() => handleViewMembership(membership.userId, membership.id)}
                      className="bg-white border border-[#e8e8e8] rounded-[12px] px-3 py-[10px] hover:bg-[#f1f1f3] transition-colors"
                    >
                      <Eye className="w-[14px] h-[14px] text-[#686868]" />

                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Add Membership Drawer */}
      <AddMembershipDrawer isOpen={isDrawerOpen} onClose={() => setIsDrawerOpen(false)} onSuccess={() => void fetchMemberships()} />
    </div>
  );
};

export default MembershipList;
