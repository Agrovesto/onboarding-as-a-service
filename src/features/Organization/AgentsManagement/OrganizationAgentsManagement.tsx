import { Menu, Transition } from '@headlessui/react';
import { Building2, Filter, MoreHorizontal, PencilLine, Plus, Search, Trash2 } from 'lucide-react';
import { Fragment, type ReactNode, useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';

import { Active_Locations, Total_Agents, Total_Equity_Paid, Total_Input_Disbursement, Total_Product_Sold } from '@/components/iconSvgs';
import ConfirmDeleteModal from '@/components/ui/ConfirmDeleteModal';
import AddOrganizationAgentDrawer from '@/features/Organization/AgentsManagement/AddOrganizationAgentDrawer';
import CreateOrganizationRoleModal from '@/features/Organization/AgentsManagement/CreateOrganizationRoleModal';
import CreateOrganizationLocationDrawer from '@/features/Organization/WarehouseManagement/CreateOrganizationLocationDrawer';
import { useAppSelector } from '@/hooks';
import { agentManagementOverview, deleteLocation, getAgents, getLocations } from '@/services/organization';
import type {
  AgentManagementOverviewResponse,
  GetAgentsResponse,
  GetLocationsResponse,
} from '@/services/organization/type';
import { selectBusinessCode } from '@/states/slices/businessReducer';
import {
  coalesceTrimmedLocationString,
  normalizeLocationListRows,
  resolveAssignedAgentCount,
  resolveLocationActiveStatus,
  resolveLocationUsageStock,
} from '@/utils/organizationWarehouse';

type LocationRow = GetLocationsResponse['data'][number];

type MainTab = 'agents' | 'locations';
type AgentSortOption = 'name_asc' | 'name_desc' | 'subscribers_desc';
type LocationStatusFilter = 'all' | 'active' | 'inactive';
type LocationSortOption = 'name_asc' | 'name_desc' | 'stock_desc';

interface AgentRow {
  agentId: number;
  userId: string;
  name: string;
  locationCount: number;
  roleCount: number;
  subscribers: number;
  inputDisbursed: number;
  equityPaid: number;
  productSold: number;
}

const currencyFormatter: Intl.NumberFormat = new Intl.NumberFormat('en-NG', {
  style: 'currency',
  currency: 'NGN',
  maximumFractionDigits: 0,
});

const numberFormatter: Intl.NumberFormat = new Intl.NumberFormat('en-NG');
const normalizeText = (value: unknown): string =>
  typeof value === 'string' ? value.toLowerCase() : '';

const OrganizationAgentsManagement = () => {
  const businessCode = useAppSelector(selectBusinessCode);
  const [activeTab, setActiveTab] = useState<MainTab>('agents');
  const [overview, setOverview] = useState<AgentManagementOverviewResponse['data'] | null>(null);
  const [agents, setAgents] = useState<AgentRow[]>([]);
  const [overviewLoading, setOverviewLoading] = useState<boolean>(false);
  const [agentsLoading, setAgentsLoading] = useState<boolean>(false);
  const [overviewError, setOverviewError] = useState<string | null>(null);
  const [agentsError, setAgentsError] = useState<string | null>(null);
  const [locations, setLocations] = useState<LocationRow[]>([]);
  const [locationsLoading, setLocationsLoading] = useState<boolean>(false);
  const [locationsError, setLocationsError] = useState<string | null>(null);
  const [agentSearchText, setAgentSearchText] = useState<string>('');
  const [locationSearchText, setLocationSearchText] = useState<string>('');
  const [agentSort, setAgentSort] = useState<AgentSortOption>('name_asc');
  const [locationStatusFilter, setLocationStatusFilter] = useState<LocationStatusFilter>('all');
  const [locationTypeFilter, setLocationTypeFilter] = useState<string>('all');
  const [locationSort, setLocationSort] = useState<LocationSortOption>('name_asc');
  const [pageNumber, setPageNumber] = useState<number>(1);
  const pageSize = 10;
  const [isAddAgentDrawerOpen, setIsAddAgentDrawerOpen] = useState<boolean>(false);
  const [isCreateLocationDrawerOpen, setIsCreateLocationDrawerOpen] = useState<boolean>(false);
  const [isCreateRoleModalOpen, setIsCreateRoleModalOpen] = useState<boolean>(false);
  const [editingLocation, setEditingLocation] = useState<LocationRow | null>(null);
  const [deleteTargetLocation, setDeleteTargetLocation] = useState<LocationRow | null>(null);
  const [isDeletingLocation, setIsDeletingLocation] = useState(false);


  // fetch agent management overview
  const fetchOverview = useCallback(async (): Promise<void> => {
    if (!businessCode) return;
    setOverviewLoading(true);
    setOverviewError(null);
    try {
      const response = await agentManagementOverview({ businessCode });
      setOverview(response.data);
    } catch (error) {
      console.error('Failed to fetch agent management overview', error);
      setOverviewError('Unable to load overview cards.');
      setOverview(null);
    } finally {
      setOverviewLoading(false);
    }
  }, [businessCode]);

  // fetch organization agents
  const fetchAgents = useCallback(async (): Promise<void> => {
    if (!businessCode) return;
    setAgentsLoading(true);
    setAgentsError(null);
    try {
      const response: GetAgentsResponse = await getAgents({ businessCode });
      const mappedRows: AgentRow[] = response.data.map((agent) => ({
        agentId: agent.agentId,
        userId: agent.userId,
        name: agent.name,
        locationCount: agent.locationCount,
        roleCount: agent.roleCount,
        subscribers: agent.subscribers,
        inputDisbursed: agent.inputDisbursed,
        equityPaid: agent.equityPaid,
        productSold: agent.productSold,
      }));
      setAgents(mappedRows);
    } catch (error) {
      console.error('Failed to fetch organization agents', error);
      setAgentsError('Unable to load agent records.');
      setAgents([]);
    } finally {
      setAgentsLoading(false);
    }
  }, [businessCode]);

  // fetch organization locations
  const fetchLocations = useCallback(async (): Promise<void> => {
    if (!businessCode) return;
    setLocationsLoading(true);
    setLocationsError(null);
    try {
      const response: GetLocationsResponse = await getLocations({ businessCode });
      setLocations(normalizeLocationListRows(response.data));
    } catch (error) {
      console.error('Failed to fetch organization locations', error);
      setLocationsError('Unable to load locations.');
      setLocations([]);
    } finally {
      setLocationsLoading(false);
    }
  }, [businessCode]);

  // fetch agent management overview and agents on component mount
  useEffect(() => {
    void fetchOverview();
    void fetchAgents();
  }, [fetchOverview, fetchAgents]);

  // fetch organization locations on active tab change
  useEffect(() => {
    if (activeTab !== 'locations' || !businessCode) return;
    void fetchLocations();
  }, [activeTab, businessCode, fetchLocations]);

  // reset page number on search text change or active tab change
  useEffect(() => {
    setPageNumber(1);
  }, [agentSearchText, locationSearchText, activeTab, agentSort, locationSort, locationStatusFilter, locationTypeFilter]);

  // filter agents based on search text
  const filteredAgents = useMemo(() => {
    const normalizedSearch = agentSearchText.trim().toLowerCase();
    const searchedRows = !normalizedSearch
      ? agents
      : agents.filter((agent) => (
        agent.name.toLowerCase().includes(normalizedSearch) ||
        agent.userId.toLowerCase().includes(normalizedSearch)
      ));
    const rows = [...searchedRows];
    if (agentSort === 'name_desc') {
      rows.sort((a, b) => b.name.localeCompare(a.name, 'en'));
      return rows;
    }
    if (agentSort === 'subscribers_desc') {
      rows.sort((a, b) => b.subscribers - a.subscribers);
      return rows;
    }
    rows.sort((a, b) => a.name.localeCompare(b.name, 'en'));
    return rows;
  }, [agentSearchText, agents, agentSort]);

  // filter locations based on search text
  const filteredLocations = useMemo(() => {
    const normalizedSearch = locationSearchText.trim().toLowerCase();
    const searchedRows = !normalizedSearch
      ? locations
      : locations.filter((loc) => (
        normalizeText(loc.locationName).includes(normalizedSearch) ||
        normalizeText(loc.address).includes(normalizedSearch) ||
        normalizeText(loc.locationTypeName).includes(normalizedSearch) ||
        normalizeText(loc.locationStatus).includes(normalizedSearch)
      ));
    const statusRows = locationStatusFilter === 'all'
      ? searchedRows
      : searchedRows.filter((loc) => (
        locationStatusFilter === 'active'
          ? resolveLocationActiveStatus(loc)
          : !resolveLocationActiveStatus(loc)
      ));
    const typeRows = locationTypeFilter === 'all'
      ? statusRows
      : statusRows.filter((loc) => loc.locationTypeName === locationTypeFilter);

    const rows = [...typeRows];
    if (locationSort === 'name_desc') {
      rows.sort((a, b) => b.locationName.localeCompare(a.locationName, 'en'));
      return rows;
    }
    if (locationSort === 'stock_desc') {
      rows.sort((a, b) => resolveLocationUsageStock(b) - resolveLocationUsageStock(a));
      return rows;
    }
    rows.sort((a, b) => a.locationName.localeCompare(b.locationName, 'en'));
    return rows;
  }, [locationSearchText, locations, locationSort, locationStatusFilter, locationTypeFilter]);

  const locationTypeOptions = useMemo(() => {
    const unique = new Set<string>();
    locations.forEach((loc) => {
      const typeName = coalesceTrimmedLocationString(loc.locationTypeName);
      if (typeName) unique.add(typeName);
    });
    return Array.from(unique).sort((a, b) => a.localeCompare(b, 'en'));
  }, [locations]);

  // calculate total pages based on active tab and filtered data length
  const totalPages = useMemo(() => {
    const len = activeTab === 'agents' ? filteredAgents.length : filteredLocations.length;
    return Math.max(1, Math.ceil(len / pageSize));
  }, [activeTab, filteredAgents.length, filteredLocations.length, pageSize]);

  // paginate agents and locations based on page number and page size
  const paginatedAgents = filteredAgents.slice((pageNumber - 1) * pageSize, pageNumber * pageSize);
  const paginatedLocations = filteredLocations.slice((pageNumber - 1) * pageSize, pageNumber * pageSize);

  const formatCount = (value: number | undefined): string => numberFormatter.format(value ?? 0);
  const formatCurrency = (value: number | undefined): string => currencyFormatter.format(value ?? 0);

  const handlePageChange = (nextPage: number): void => {
    if (nextPage < 1 || nextPage > totalPages) return;
    setPageNumber(nextPage);
  };

  const openCreateLocation = (): void => {
    setEditingLocation(null);
    setIsCreateLocationDrawerOpen(true);
  };

  const openEditLocation = (location: LocationRow): void => {
    setEditingLocation(location);
    setIsCreateLocationDrawerOpen(true);
  };

  const handleDeleteLocation = async (): Promise<void> => {
    if (!businessCode) return;
    if (!deleteTargetLocation) return;
    setIsDeletingLocation(true);
    try {
      const response = await deleteLocation({ businessCode, id: deleteTargetLocation.id });
      if (!response.succeeded) {
        toast.error(response.message || 'Failed to delete location');
        return;
      }
      toast.success(response.message || 'Location deleted successfully.');
      setDeleteTargetLocation(null);
      await Promise.all([fetchLocations(), fetchOverview()]);
    } catch (error) {
      console.error('Failed to delete location', error);
      toast.error('Failed to delete location');
    } finally {
      setIsDeletingLocation(false);
    }
  };

  const activeSearchText = activeTab === 'agents' ? agentSearchText : locationSearchText;
  const setActiveSearchText = (value: string): void => {
    if (activeTab === 'agents') {
      setAgentSearchText(value);
      return;
    }
    setLocationSearchText(value);
  };

  return (
    <div className="w-full p-4 lg:p-6">
      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>

          <p className="mt-1 text-[14px] text-[#686868]">
            Create and manage hub managers, assign inputs, and track performance across all locations.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={openCreateLocation}
            disabled={!businessCode}
            className="inline-flex items-center gap-2 rounded-[14px] border border-[#e4e4e6] bg-white px-4 py-2 text-[14px] text-[#1e1e1e] hover:bg-[#f9fafb] disabled:cursor-not-allowed disabled:text-[#b0b0b0]"
          >
            <Building2 className="h-4 w-4" />
            Create Location
          </button>
          <button
            type="button"
            onClick={() => setIsAddAgentDrawerOpen(true)}
            disabled={!businessCode}
            className="inline-flex items-center gap-2 rounded-[14px] border border-[#059669] bg-[#059669] px-4 py-2 text-[14px] text-white shadow-[0px_1px_2px_0px_rgba(12,156,111,0.48)] hover:bg-[#047857] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            Create Agent
          </button>
          <button
            type="button"
            onClick={() => setIsCreateRoleModalOpen(true)}
            disabled={!businessCode}
            className="inline-flex items-center gap-2 rounded-[14px] border border-[#059669] bg-[#059669] px-4 py-2 text-[14px] text-white shadow-[0px_1px_2px_0px_rgba(12,156,111,0.48)] hover:bg-[#047857] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            Create Role
          </button>
        </div>
      </div>

      <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-5">
        <OverviewCard
          title="Total Agent"
          value={overviewLoading ? '...' : formatCount(overview?.totalAgents)}
          icon={<Total_Agents />}
          error={overviewError}
        />
        <OverviewCard
          title="Active Locations"
          value={overviewLoading ? '...' : formatCount(overview?.totalActiveLocations)}
          icon={<Active_Locations />}
          error={overviewError}
        />
        <OverviewCard
          title="Total Inputs Disbursed"
          value={overviewLoading ? '...' : formatCount(overview?.totalInputDisbursed)}
          icon={<Total_Input_Disbursement />}
          error={overviewError}
        />
        <OverviewCard
          title="Total Equity Paid"
          value={overviewLoading ? '...' : formatCurrency(overview?.totalEquityPaid)}
          icon={<Total_Equity_Paid />}
          error={overviewError}
        />
        <OverviewCard
          title="Total Product Sold"
          value={overviewLoading ? '...' : formatCount(overview?.totalProduceSold)}
          icon={<Total_Product_Sold />}
          error={overviewError}
        />
      </div>

      <div className="rounded-[16px] border border-[#e4e4e6] bg-white">
        <div className="flex flex-col gap-4 border-b border-[#efeff3] p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setActiveTab('agents')}
              className={`border-b-2 pb-2 text-[14px] font-medium ${activeTab === 'agents'
                ? 'border-[#059669] text-[#059669]'
                : 'border-transparent text-[#8f8f8f]'
                }`}
            >
              Agents
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('locations')}
              className={`border-b-2 pb-2 text-[14px] font-medium ${activeTab === 'locations'
                ? 'border-[#059669] text-[#059669]'
                : 'border-transparent text-[#8f8f8f]'
                }`}
            >
              Locations
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            <div className="flex items-center gap-2 rounded-[12px] border border-[#e4e4e6] px-3 py-2">
              <Search className="h-4 w-4 text-[#b0b0b0]" />
              <input
                value={activeSearchText}
                onChange={(event) => setActiveSearchText(event.target.value)}
                placeholder={activeTab === 'agents' ? 'Search agents' : 'Search locations'}
                className="text-[13px] text-[#686868] outline-none"
              />
            </div>
            <Menu as="div" className="relative inline-block text-left">
              <Menu.Button
                type="button"
                className="inline-flex items-center gap-2 rounded-[12px] border border-[#e4e4e6] px-3 py-2 text-[13px] text-[#686868]"
              >
                <Filter className="h-4 w-4" />
                Filter
              </Menu.Button>
              <Transition
                as={Fragment}
                enter="transition ease-out duration-100"
                enterFrom="transform opacity-0 scale-95"
                enterTo="transform opacity-100 scale-100"
                leave="transition ease-in duration-75"
                leaveFrom="transform opacity-100 scale-100"
                leaveTo="transform opacity-0 scale-95"
              >
                <Menu.Items className="absolute right-0 z-20 mt-2 w-[220px] origin-top-right rounded-[12px] border border-[#e8e8e8] bg-white p-2 shadow-lg focus:outline-none">
                  {activeTab === 'agents' ? (
                    <>
                      <p className="px-2 py-1 text-[11px] uppercase tracking-wide text-[#9ca3af]">Sort agents</p>
                      <Menu.Item>
                        {({ focus }) => (
                          <button
                            type="button"
                            onClick={() => setAgentSort('name_asc')}
                            className={`block w-full rounded-[8px] px-2 py-2 text-left text-[13px] text-[#686868] ${focus ? 'bg-[#f6f6f6]' : ''}`}
                          >
                            Name (A-Z)
                          </button>
                        )}
                      </Menu.Item>
                      <Menu.Item>
                        {({ focus }) => (
                          <button
                            type="button"
                            onClick={() => setAgentSort('name_desc')}
                            className={`block w-full rounded-[8px] px-2 py-2 text-left text-[13px] text-[#686868] ${focus ? 'bg-[#f6f6f6]' : ''}`}
                          >
                            Name (Z-A)
                          </button>
                        )}
                      </Menu.Item>
                      <Menu.Item>
                        {({ focus }) => (
                          <button
                            type="button"
                            onClick={() => setAgentSort('subscribers_desc')}
                            className={`block w-full rounded-[8px] px-2 py-2 text-left text-[13px] text-[#686868] ${focus ? 'bg-[#f6f6f6]' : ''}`}
                          >
                            Subscribers (high first)
                          </button>
                        )}
                      </Menu.Item>
                    </>
                  ) : (
                    <>
                      <p className="px-2 py-1 text-[11px] uppercase tracking-wide text-[#9ca3af]">Status</p>
                      <div className="grid grid-cols-3 gap-1 px-1 pb-2">
                        <button type="button" onClick={() => setLocationStatusFilter('all')} className={`rounded-[8px] px-2 py-1 text-[12px] ${locationStatusFilter === 'all' ? 'bg-[#e8f6ed] text-[#059669]' : 'text-[#686868] hover:bg-[#f6f6f6]'}`}>All</button>
                        <button type="button" onClick={() => setLocationStatusFilter('active')} className={`rounded-[8px] px-2 py-1 text-[12px] ${locationStatusFilter === 'active' ? 'bg-[#e8f6ed] text-[#059669]' : 'text-[#686868] hover:bg-[#f6f6f6]'}`}>Active</button>
                        <button type="button" onClick={() => setLocationStatusFilter('inactive')} className={`rounded-[8px] px-2 py-1 text-[12px] ${locationStatusFilter === 'inactive' ? 'bg-[#f3f4f6] text-[#6A6A6A]' : 'text-[#686868] hover:bg-[#f6f6f6]'}`}>Inactive</button>
                      </div>

                      <p className="px-2 py-1 text-[11px] uppercase tracking-wide text-[#9ca3af]">Type</p>
                      <select
                        value={locationTypeFilter}
                        onChange={(event) => setLocationTypeFilter(event.target.value)}
                        className="mb-2 w-full rounded-[8px] border border-[#e4e4e6] px-2 py-2 text-[13px] text-[#686868] outline-none"
                      >
                        <option value="all">All types</option>
                        {locationTypeOptions.map((type) => (
                          <option key={type} value={type}>{type}</option>
                        ))}
                      </select>

                      <p className="px-2 py-1 text-[11px] uppercase tracking-wide text-[#9ca3af]">Sort locations</p>
                      <Menu.Item>
                        {({ focus }) => (
                          <button
                            type="button"
                            onClick={() => setLocationSort('name_asc')}
                            className={`block w-full rounded-[8px] px-2 py-2 text-left text-[13px] text-[#686868] ${focus ? 'bg-[#f6f6f6]' : ''}`}
                          >
                            Name (A-Z)
                          </button>
                        )}
                      </Menu.Item>
                      <Menu.Item>
                        {({ focus }) => (
                          <button
                            type="button"
                            onClick={() => setLocationSort('name_desc')}
                            className={`block w-full rounded-[8px] px-2 py-2 text-left text-[13px] text-[#686868] ${focus ? 'bg-[#f6f6f6]' : ''}`}
                          >
                            Name (Z-A)
                          </button>
                        )}
                      </Menu.Item>
                      <Menu.Item>
                        {({ focus }) => (
                          <button
                            type="button"
                            onClick={() => setLocationSort('stock_desc')}
                            className={`block w-full rounded-[8px] px-2 py-2 text-left text-[13px] text-[#686868] ${focus ? 'bg-[#f6f6f6]' : ''}`}
                          >
                            Total stock (high first)
                          </button>
                        )}
                      </Menu.Item>
                    </>
                  )}
                </Menu.Items>
              </Transition>
            </Menu>
          </div>
        </div>

        {activeTab === 'agents' && (
          <div className="p-4">
            <div className="overflow-x-auto rounded-[12px] border border-[#efeff3]">
              <table className="min-w-full">
                <thead className="bg-[#fafafa]">
                  <tr>
                    <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">S/n</th>
                    <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">Agent Name</th>
                    <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">Locations</th>
                    <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">Role</th>
                    <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">Subscribers</th>
                    <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">Inputs Disbursed</th>
                    <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">Equity Paid</th>
                    <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">Products Sold</th>
                    <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#efeff3]">
                  {agentsLoading && (
                    <tr>
                      <td className="p-6 text-center text-[13px] text-[#686868]" colSpan={9}>Loading agents...</td>
                    </tr>
                  )}
                  {!agentsLoading && agentsError && (
                    <tr>
                      <td className="p-6 text-center text-[13px] text-[#D14343]" colSpan={9}>{agentsError}</td>
                    </tr>
                  )}
                  {!agentsLoading && !agentsError && paginatedAgents.length === 0 && (
                    <tr>
                      <td className="p-6 text-center text-[13px] text-[#686868]" colSpan={9}>No agents found.</td>
                    </tr>
                  )}
                  {!agentsLoading && !agentsError && paginatedAgents.map((agent, index) => (
                    <tr key={agent.agentId} className="hover:bg-[#fafafa]">
                      <td className="px-4 py-3 text-[13px] text-[#686868]">{(pageNumber - 1) * pageSize + index + 1}</td>
                      <td className="px-4 py-3 text-[13px] text-[#686868]">{agent.name}</td>
                      <td className="px-4 py-3 text-[13px] text-[#686868]">{formatCount(agent.locationCount)}</td>
                      <td className="px-4 py-3 text-[13px] text-[#686868]">{formatCount(agent.roleCount)}</td>
                      <td className="px-4 py-3 text-[13px] text-[#686868]">{formatCount(agent.subscribers)}</td>
                      <td className="px-4 py-3 text-[13px] text-[#686868]">{formatCount(agent.inputDisbursed)} Bags</td>
                      <td className="px-4 py-3 text-[13px] text-[#686868]">{formatCurrency(agent.equityPaid)}</td>
                      <td className="px-4 py-3 text-[13px] text-[#686868]">{formatCurrency(agent.productSold)}</td>
                      <td className="px-4 py-3 text-[13px]">
                        <Link
                          to={`/organization/agents/view-agent/${agent.userId}`}
                          className="rounded-[10px] border border-[#e8e8e8] px-3 py-2 text-[#686868] hover:bg-[#f6f6f6]"
                        >
                          View
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {totalPages > 1 && (
              <div className="mt-4 flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => handlePageChange(pageNumber - 1)}
                  disabled={pageNumber === 1}
                  className="rounded-[10px] border border-[#e4e4e6] px-3 py-2 text-[13px] text-[#686868] disabled:opacity-50"
                >
                  Prev
                </button>
                <span className="text-[13px] text-[#686868]">{pageNumber}</span>
                <button
                  type="button"
                  onClick={() => handlePageChange(pageNumber + 1)}
                  disabled={pageNumber === totalPages}
                  className="rounded-[10px] border border-[#e4e4e6] px-3 py-2 text-[13px] text-[#686868] disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            )}
          </div>
        )}

        {activeTab === 'locations' && (
          <div className="p-4">
            <div className="overflow-x-auto rounded-[12px] border border-[#efeff3]">
              <table className="min-w-full">
                <thead className="bg-[#fafafa]">
                  <tr>
                    <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">S/n</th>
                    <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">Location Name</th>
                    <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">Location Type</th>
                    <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">Address</th>
                    <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">Capacity</th>
                    <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">Current Usage</th>
                    <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">Assigned Agents</th>
                    <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">Total Stock</th>
                    <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">Status</th>
                    <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#efeff3]">
                  {locationsLoading && (
                    <tr>
                      <td className="p-6 text-center text-[13px] text-[#686868]" colSpan={10}>Loading locations...</td>
                    </tr>
                  )}
                  {!locationsLoading && locationsError && (
                    <tr>
                      <td className="p-6 text-center text-[13px] text-[#D14343]" colSpan={10}>{locationsError}</td>
                    </tr>
                  )}
                  {!locationsLoading && !locationsError && paginatedLocations.length === 0 && (
                    <tr>
                      <td className="p-6 text-center text-[13px] text-[#686868]" colSpan={10}>No locations found.</td>
                    </tr>
                  )}
                  {!locationsLoading && !locationsError && paginatedLocations.map((loc, index) => (
                    <tr key={loc.id} className="hover:bg-[#fafafa]">
                      <td className="px-4 py-3 text-[13px] text-[#686868]">{(pageNumber - 1) * pageSize + index + 1}</td>
                      <td className="max-w-[140px] truncate px-4 py-3 text-[13px] text-[#686868]" title={loc.locationName}>
                        {loc.locationName}
                      </td>
                      <td className="max-w-[120px] truncate px-4 py-3 text-[13px] text-[#686868]" title={coalesceTrimmedLocationString(loc.locationTypeName) || undefined}>
                        {coalesceTrimmedLocationString(loc.locationTypeName) || '—'}
                      </td>
                      <td className="max-w-[200px] truncate px-4 py-3 text-[13px] text-[#686868]" title={coalesceTrimmedLocationString(loc.address) || undefined}>
                        {coalesceTrimmedLocationString(loc.address) || '—'}
                      </td>
                      <td className="px-4 py-3 text-[13px] text-[#686868]">{formatCount(loc.capacity)}</td>
                      <td className="px-4 py-3 text-[13px] text-[#686868]">
                        {formatCount(resolveLocationUsageStock(loc))}
                      </td>
                      <td className="px-4 py-3 text-[13px] text-[#686868]">
                        {formatCount(resolveAssignedAgentCount(loc))}
                      </td>
                      <td className="px-4 py-3 text-[13px] text-[#686868]">
                        {formatCount(loc.stockLevel)}
                      </td>
                      <td className="px-4 py-3 text-[13px]">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[12px] font-medium ${resolveLocationActiveStatus(loc)
                            ? 'bg-[#d1fae5] text-[#059669]'
                            : 'bg-[#E9E9E9] text-[#6A6A6A]'
                            }`}
                        >
                          <span className="h-1.5 w-1.5 rounded-full bg-current" />
                          {resolveLocationActiveStatus(loc) ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-[13px]">
                        <Menu as="div" className="relative inline-block text-left">
                          <Menu.Button
                            type="button"
                            className="rounded-[10px] border border-[#e8e8e8] p-2 text-[#686868] hover:bg-[#f6f6f6]"
                            aria-label="Row actions"
                          >
                            <MoreHorizontal className="h-4 w-4" />
                          </Menu.Button>
                          <Transition
                            as={Fragment}
                            enter="transition ease-out duration-100"
                            enterFrom="transform opacity-0 scale-95"
                            enterTo="transform opacity-100 scale-100"
                            leave="transition ease-in duration-75"
                            leaveFrom="transform opacity-100 scale-100"
                            leaveTo="transform opacity-0 scale-95"
                          >
                            <Menu.Items className="absolute right-0 z-20 mt-2 w-[160px] origin-top-right rounded-[12px] border border-[#e8e8e8] bg-white py-1 shadow-lg focus:outline-none">
                              <Menu.Item>
                                {({ focus }) => (
                                  <button
                                    type="button"
                                    onClick={() => openEditLocation(loc)}
                                    className={` w-full px-3 py-2 text-left text-[13px] text-[#686868] flex items-center gap-2 ${focus ? 'bg-[#f6f6f6]' : ''}`}
                                  >
                                    <PencilLine className="h-4 w-4" />
                                    Edit
                                  </button>
                                )}
                              </Menu.Item>
                              <Menu.Item>
                                {({ focus }) => (
                                  <button
                                    type="button"
                                    onClick={() => setDeleteTargetLocation(loc)}
                                    className={` w-full px-3 py-2 text-left text-[13px] text-[#D14343] flex items-center gap-2 ${focus ? 'bg-[#fef2f2]' : ''}`}
                                  >
                                    <Trash2 className="h-4 w-4" />
                                    Remove
                                  </button>
                                )}
                              </Menu.Item>
                            </Menu.Items>
                          </Transition>
                        </Menu>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {totalPages > 1 && (
              <div className="mt-4 flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => handlePageChange(pageNumber - 1)}
                  disabled={pageNumber === 1}
                  className="rounded-[10px] border border-[#e4e4e6] px-3 py-2 text-[13px] text-[#686868] disabled:opacity-50"
                >
                  Prev
                </button>
                <span className="text-[13px] text-[#686868]">{pageNumber}</span>
                <button
                  type="button"
                  onClick={() => handlePageChange(pageNumber + 1)}
                  disabled={pageNumber === totalPages}
                  className="rounded-[10px] border border-[#e4e4e6] px-3 py-2 text-[13px] text-[#686868] disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {businessCode && (
        <>
          <AddOrganizationAgentDrawer
            isOpen={isAddAgentDrawerOpen}
            onClose={() => setIsAddAgentDrawerOpen(false)}
            onSuccess={() => {
              void fetchOverview();
              void fetchAgents();
              setActiveTab('agents');
            }}
            businessCode={businessCode}
          />
          <CreateOrganizationLocationDrawer
            isOpen={isCreateLocationDrawerOpen}
            onClose={() => {
              setIsCreateLocationDrawerOpen(false);
              setEditingLocation(null);
            }}
            onSuccess={() => {
              setActiveTab('locations');
              void fetchOverview();
              void fetchLocations();
            }}
            businessCode={businessCode}
            mode={editingLocation ? 'edit' : 'create'}
            locationId={editingLocation?.id}
            initialLocation={editingLocation ? {
              locationName: editingLocation.locationName,
              locationTypeId: editingLocation.locationTypeId,
              stateId: 0,
              lgaId: 0,
              address: coalesceTrimmedLocationString(editingLocation.address),
              capacity: editingLocation.capacity,
              capacityType: editingLocation.capacityType,
            } : undefined}
          />
          <CreateOrganizationRoleModal
            isOpen={isCreateRoleModalOpen}
            onClose={() => setIsCreateRoleModalOpen(false)}
            businessCode={businessCode}
            onSuccess={() => {
              void fetchOverview();
            }}
          />
          <ConfirmDeleteModal
            isOpen={Boolean(deleteTargetLocation)}
            title="Remove location"
            description={`Are you sure you want to remove "${deleteTargetLocation?.locationName ?? ''}"? This action cannot be undone.`}
            onCancel={() => {
              if (isDeletingLocation) return;
              setDeleteTargetLocation(null);
            }}
            onConfirm={() => void handleDeleteLocation()}
            isSubmitting={isDeletingLocation}
            confirmText="Remove"
          />
        </>
      )}
    </div>
  );
};

interface OverviewCardProps {
  title: string;
  value: string;
  icon: ReactNode;
  error: string | null;
}

const OverviewCard = ({ title, value, icon, error }: OverviewCardProps) => {
  return (
    <div className="rounded-[12px] border border-[#EFEFF3] bg-white p-4">
      <div className="mb-3">
        {icon}
      </div>
      <p className="text-[13px] text-[#7a7a7a]">{title}</p>
      <p className="mt-1 text-[20px] font-semibold leading-none text-[#1e1e1e]">{error ? '--' : value}</p>
    </div>
  );
};

export default OrganizationAgentsManagement;

