import { Search, Filter, Eye, Plus, ChevronDown } from 'lucide-react';
import moment from 'moment';
import { useEffect, useState, useRef, useCallback } from 'react';
import toast from 'react-hot-toast';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';

import AddMembershipDrawer from './AddMembershipDrawer';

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

  const handleViewMembership = (membershipId: string) => {
    void navigate(`/agent/membership/${membershipId}`);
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
    <div className="w-full p-6">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-[#1e1e1e] text-[24px] font-semibold mb-2">Membership</h1>
        <p className="text-[#686868] text-[14px]">
          Manage and monitor all registered memberships and their farmers.
        </p>
      </div>

      {/* Action Bar */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 mb-6">
        <div className="relative w-full lg:w-96">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-[#b9b9b9]" />
            <input
              type="text"
              placeholder="Search Memberships"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-[#e4e4e6] rounded-[12px] text-[13px] text-[#1e1e1e] focus:outline-none focus:ring-2 focus:ring-[#059669] focus:border-transparent"
            />
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Filter Button */}
          <div className="relative" ref={filterRef}>
            <button
              onClick={() => setIsFilterOpen(!isFilterOpen)}
              className="flex items-center gap-2 px-4 py-2 bg-white border border-[#e4e4e6] rounded-[12px] text-[#686868] text-[14px] font-medium hover:bg-[#f9f9f9] transition-colors"
            >
              <Filter className="w-4 h-4" />
              Filter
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
            className="flex items-center gap-2 px-4 py-2 bg-[#059669] text-white rounded-[12px] text-[14px] font-medium hover:bg-[#047857] transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add Membership
          </button>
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
        <div className="bg-white border border-[#e4e4e6] rounded-[16px] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-[#f9f9f9] border-b border-[#e4e4e6]">
                <tr>
                  <th className="px-6 py-3 text-left text-[#686868] text-[13px] font-medium">S/n</th>
                  <th className="px-6 py-3 text-left text-[#686868] text-[13px] font-medium">Membership Name</th>
                  <th className="px-6 py-3 text-left text-[#686868] text-[13px] font-medium">Type</th>
                  <th className="px-6 py-3 text-left text-[#686868] text-[13px] font-medium">Level</th>
                  <th className="px-6 py-3 text-left text-[#686868] text-[13px] font-medium">Farmers</th>
                  <th className="px-6 py-3 text-left text-[#686868] text-[13px] font-medium">Status</th>
                  <th className="px-6 py-3 text-left text-[#686868] text-[13px] font-medium">Date added</th>
                  <th className="px-6 py-3 text-left text-[#686868] text-[13px] font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e4e4e6]">
                {memberships.map((membership, index) => (
                  <tr key={membership.id} className="hover:bg-[#f9f9f9] transition-colors">
                    <td className="px-6 py-4 text-[#1e1e1e] text-[13px]">{index + 1}</td>
                    <td className="px-6 py-4 text-[#1e1e1e] text-[13px] font-medium">{membership.name}</td>
                    <td className="px-6 py-4 text-[#686868] text-[13px]">{membership.membershipType || 'N/A'}</td>
                    <td className="px-6 py-4 text-[#686868] text-[13px]">{membership.tier || 'N/A'}</td>
                    <td className="px-6 py-4 text-[#1e1e1e] text-[13px]">{membership.totalFarmers || 0}</td>
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-[#f0fdf4] text-[#059669] text-[12px] font-medium">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#059669]"></span>
                        Active
                      </span>
                    </td>
                    <td className="px-6 py-4 text-[#686868] text-[13px]">
                      {membership.onBoardedOn ? formatDate(membership.onBoardedOn) : 'N/A'}
                    </td>
                    <td className="px-6 py-4">
                      <button
                        onClick={() => handleViewMembership(membership.userId)}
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
        </div>
      )}

      {/* Add Membership Drawer */}
      <AddMembershipDrawer isOpen={isDrawerOpen} onClose={() => setIsDrawerOpen(false)} onSuccess={fetchMemberships} />
    </div>
  );
};

export default MembershipList;
