/* eslint-disable @typescript-eslint/no-unnecessary-condition */
import { ChevronDown, Filter, MoreHorizontal, Eye } from 'lucide-react';
import moment from 'moment';
import { useCallback, useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';

import { Plus_Icon } from '@/assets/images';
import AddAgentDrawer from '@/components/membership/AddAgentDrawer';
import AssignAgentToFarmerModal from '@/components/membership/AssignAgentToFarmerModal';
import TablePagination from '@/components/ui/TablePagination';
import { useAppSelector } from '@/hooks';
import { getMembershipAgents } from '@/services/membership';
import { selectBusinessCode } from '@/states/slices/businessReducer';
import { getApiErrorMessage } from '@/utils/getApiErrorMessage';

interface AgentRow {
  id: number;
  agentUserId: string;
  agentName: string;
  phoneNumber: string;
  totalAssignedFarmers: number;
  status: string;
  dateAdded: string;
  state: string;
  lga: string;
}

type AgentApiRow = {
  id: number;
  agentUserId: string;
  agentName: string;
  phoneNumber: string;
  totalAssignedFarmers: number;
  status: string;
  dateAdded: string;
  state?: string;
  lga?: string;
};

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

/**
 * Extracts an agent list from a membership agents API payload.
 *
 * @param data - Raw `response.data`
 * @returns Agent rows when present, otherwise null
 */
const extractMembershipAgentsList = (data: unknown): AgentApiRow[] | null => {
  if (Array.isArray(data)) {
    return data as AgentApiRow[];
  }
  if (data != null && typeof data === 'object' && Array.isArray((data as { data?: unknown }).data)) {
    return (data as { data: AgentApiRow[] }).data;
  }
  return null;
};

const formatAgentId = (userId: string | undefined): string => {
  if (!userId) return 'AGV-000000';
  const slice = userId.slice(-6);
  return `AGV-${slice.padStart(6, '0')}`;
};

/** Page size used when search/date filters require a full in-memory set. */
const SEARCH_FETCH_PAGE_SIZE = 1000;

const MembershipAgentsList = () => {
  const navigate = useNavigate();
  const businessCode = useAppSelector(selectBusinessCode);
  const [agents, setAgents] = useState<AgentRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [pageNumber, setPageNumber] = useState(1);
  const [pageSize] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [dropdownIndex, setDropdownIndex] = useState<number | null>(null);
  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const [search, setSearch] = useState('');
  const [filterDateFrom, setFilterDateFrom] = useState('');
  const [filterDateTo, setFilterDateTo] = useState('');
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const filterRef = useRef<HTMLDivElement | null>(null);
  const [isAddAgentDrawerOpen, setIsAddAgentDrawerOpen] = useState(false);
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [assignAgentUserId, setAssignAgentUserId] = useState<string | null>(null);

  const hasDateFilter = filterDateFrom !== '' || filterDateTo !== '';
  const useClientPaging = search.trim().length > 0 || hasDateFilter;
  const fetchPageNumber = useClientPaging ? 1 : pageNumber;
  const fetchPageSize = useClientPaging ? SEARCH_FETCH_PAGE_SIZE : pageSize;

  const getAgents = useCallback(async () => {
    if (!businessCode) return;
    setIsLoading(true);
    try {
      const response = await getMembershipAgents({
        businessCode,
        pageNumber: fetchPageNumber,
        pageSize: fetchPageSize,
      });
      const raw = response as unknown as { data?: unknown; totalPages?: number; count?: number; succeeded?: boolean; message?: string | null };
      const list = extractMembershipAgentsList(raw.data);

      if (list != null) {
        const rows: AgentRow[] = list.map((a) => ({
          id: a.id,
          agentUserId: a.agentUserId ?? '',
          agentName: a.agentName ?? 'N/A',
          phoneNumber: a.phoneNumber ?? 'N/A',
          totalAssignedFarmers: a.totalAssignedFarmers ?? 0,
          status: a.status ?? 'N/A',
          dateAdded: a.dateAdded ?? '',
          state: a.state ?? '',
          lga: a.lga ?? '',
        }));
        setAgents(rows);
        if (!useClientPaging) {
          const responseTotalPages =
            typeof response.totalPages === 'number' && response.totalPages > 0
              ? response.totalPages
              : null;
          const rawTotalPages =
            typeof raw.totalPages === 'number' && raw.totalPages > 0 ? raw.totalPages : null;
          setTotalPages(
            responseTotalPages
              ?? rawTotalPages
              ?? Math.max(1, Math.ceil((response.count ?? raw.count ?? rows.length) / pageSize)),
          );
        }
        return;
      }

      if (response.succeeded === false || raw.succeeded === false) {
        setAgents([]);
        setTotalPages(1);
        toast.error(resolveApiMessage(response.message ?? raw.message, 'Failed to load agents'));
        return;
      }

      setAgents([]);
      setTotalPages(1);
    } catch (error) {
      console.error('Error fetching membership agents:', error);
      setAgents([]);
      setTotalPages(1);
      toast.error(getApiErrorMessage(error, 'Failed to load agents'));
    } finally {
      setIsLoading(false);
    }
  }, [businessCode, fetchPageNumber, fetchPageSize, pageSize, useClientPaging]);

  useEffect(() => {
    void getAgents();
  }, [getAgents]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (!dropdownRef.current?.contains(target)) setDropdownIndex(null);
      if (filterRef.current != null && !filterRef.current.contains(target)) setIsFilterOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const searchFiltered = search.trim()
    ? agents.filter(
      (a) =>
        a.agentName.toLowerCase().includes(search.toLowerCase()) ||
        a.agentUserId.toLowerCase().includes(search.toLowerCase()) ||
        a.phoneNumber?.includes(search)
    )
    : agents;

  const dateFiltered = hasDateFilter
    ? searchFiltered.filter((a) => {
      if (!a.dateAdded) return false;
      const d = moment(a.dateAdded);
      if (filterDateFrom && d.isBefore(moment(filterDateFrom).startOf('day'))) return false;
      if (filterDateTo && d.isAfter(moment(filterDateTo).endOf('day'))) return false;
      return true;
    })
    : searchFiltered;

  const displayAgents = useClientPaging
    ? dateFiltered.slice((pageNumber - 1) * pageSize, pageNumber * pageSize)
    : dateFiltered;

  useEffect(() => {
    setPageNumber(1);
  }, [filterDateFrom, filterDateTo, search]);

  useEffect(() => {
    if (!useClientPaging) return;
    setTotalPages(Math.max(1, Math.ceil(dateFiltered.length / pageSize)));
  }, [useClientPaging, dateFiltered.length, pageSize]);

  const clearDateFilter = () => {
    setFilterDateFrom('');
    setFilterDateTo('');
    setIsFilterOpen(false);
  };

  const formatDate = (dateString: string) => (dateString ? moment(dateString).format('DD MMM YYYY') : 'N/A');
  const getSerialNumber = (index: number) => (pageNumber - 1) * pageSize + index + 1;

  const openAssignModal = (agentUserId: string) => {
    setAssignAgentUserId(agentUserId);
    setIsAssignModalOpen(true);
    setDropdownIndex(null);
  };

  return (
    <div className="w-full">
      <div className="p-4 flex flex-col lg:flex-row items-start lg:items-center gap-4 lg:gap-0 justify-between mb-4">
        <div>
          <h1 className="text-[20px] font-semibold text-[#1e1e1e] mb-1">Agent</h1>
          <p className="text-[#686868] text-[14px]">
            These agents support farmer onboarding and activities under your membership.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto">
          <div className="relative w-full sm:w-[200px]">
            <div className="w-full bg-white border border-[#e4e4e6] rounded-[12px] px-[16px] py-[12px] shadow-[0px_1px_2px_0px_rgba(229,229,229,0.38)] flex items-center gap-2">
              <input
                type="text"
                placeholder="Search"
                className="text-[13px] text-[#b9b9b9] font-regular w-full outline-none"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
          <div className="flex items-center gap-2" ref={filterRef}>
            <div className="relative">
              <button
                type="button"
                onClick={() => setIsFilterOpen((o) => !o)}
                className={`bg-white px-[16px] py-[10px] border rounded-[16px] flex items-center gap-2 transition-colors ${hasDateFilter ? 'border-[#059669] text-[#059669]' : 'border-[#e5e5e5] hover:bg-[#f1f1f3]'}`}
              >
                <Filter className="w-4 h-4 text-[#686868]" />
                <span className="text-[#686868] text-[14px] font-medium">Filter</span>
                <ChevronDown className={`w-4 h-4 text-[#686868] transition-transform ${isFilterOpen ? 'rotate-180' : ''}`} />
              </button>
              {isFilterOpen && (
                <div className="absolute right-0 top-full mt-1 z-20 bg-white border border-[#e4e4e6] rounded-[12px] shadow-lg p-4 min-w-[240px]">
                  <p className="text-[13px] font-medium text-[#1e1e1e] mb-3">Date added</p>
                  <div className="space-y-3">
                    <div>
                      <label className="block text-[12px] text-[#686868] mb-1">From</label>
                      <input
                        type="date"
                        value={filterDateFrom}
                        onChange={(e) => setFilterDateFrom(e.target.value)}
                        className="w-full border border-[#e4e4e6] rounded-[8px] px-3 py-2 text-[13px] outline-none focus:ring-1 focus:ring-[#059669]"
                      />
                    </div>
                    <div>
                      <label className="block text-[12px] text-[#686868] mb-1">To</label>
                      <input
                        type="date"
                        value={filterDateTo}
                        onChange={(e) => setFilterDateTo(e.target.value)}
                        className="w-full border border-[#e4e4e6] rounded-[8px] px-3 py-2 text-[13px] outline-none focus:ring-1 focus:ring-[#059669]"
                      />
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={clearDateFilter}
                    className="mt-3 w-full py-2 text-[13px] font-medium text-[#686868] border border-[#e4e4e6] rounded-[8px] hover:bg-[#fafafa]"
                  >
                    Clear filter
                  </button>
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => setIsAddAgentDrawerOpen(true)}
              className="bg-[#059669] justify-center px-[16px] py-[10px] border border-white rounded-[16px] shadow-[0px_1px_2px_0px_rgba(12,156,111,0.48)] flex items-center gap-2 hover:bg-[#047857]"
            >
              <img src={Plus_Icon} alt="Plus" className="w-4 h-4" />
              <span className="text-white text-[14px] font-medium">Add agent</span>
            </button>
          </div>
        </div>
      </div>

      <div className="bg-white overflow-x-auto px-4">
        <div className="hidden lg:block">
          <div className="bg-[#fafafa] border rounded-[12px] border-[#e4e4e6] grid grid-cols-8 items-center">
            <div className="px-4 py-[10px] text-left"><span className="text-[#686868] text-[13px]">S/n</span></div>
            <div className="px-4 py-[10px] text-left"><span className="text-[#686868] text-[13px]">Agent ID</span></div>
            <div className="px-4 py-[10px] text-left"><span className="text-[#686868] text-[13px]">Agent Name</span></div>
            <div className="px-4 py-[10px] text-left"><span className="text-[#686868] text-[13px]">Phone Number</span></div>
            <div className="px-4 py-[10px] text-left"><span className="text-[#686868] text-[13px]">Assigned Farmers</span></div>
            <div className="px-4 py-[10px] text-left"><span className="text-[#686868] text-[13px]">Status</span></div>
            <div className="px-4 py-[10px] text-left"><span className="text-[#686868] text-[13px]">Date added</span></div>
            <div className="px-4 py-[10px] text-left"><span className="text-[#686868] text-[13px]">Action</span></div>
          </div>
          <div className="divide-y divide-[#efeff3]">
            {isLoading && (
              <div className="flex items-center justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-[#059669]" />
              </div>
            )}
            {!isLoading && displayAgents.length > 0 && displayAgents.map((agent, index) => (
              <div key={agent.agentUserId || index} className="grid grid-cols-8 items-center hover:bg-[#fafafa]">
                <div className="px-4 py-[14px] text-left text-[#686868] text-[13px]">{getSerialNumber(index)}</div>
                <div className="px-4 py-[14px] text-left text-[#686868] text-[13px] break-words">{formatAgentId(agent.agentUserId)}</div>
                <div className="px-4 py-[14px] text-left text-[#686868] text-[13px]">{agent.agentName}</div>
                <div className="px-4 py-[14px] text-left text-[#686868] text-[13px]">{agent.phoneNumber}</div>
                <div className="px-4 py-[14px] text-left text-[#686868] text-[13px]">{agent.totalAssignedFarmers}</div>
                <div className="px-4 py-[13px]">
                  <span className={`text-[13px] px-[12px] py-[2px] rounded-full ${(agent.status ?? '').toLowerCase() === 'active' ? 'text-[#16A34A] bg-[#d1fae5]' : 'text-[#6A6A6A] bg-[#E9E9E9]'}`}>
                    {agent.status === 'Active' ? '• Active' : agent.status}
                  </span>
                </div>
                <div className="px-4 py-[14px] text-left text-[#686868] text-[13px]">{formatDate(agent.dateAdded)}</div>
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
                          void navigate(`/membership/agents/view-agent/${agent.agentUserId}`);
                          setDropdownIndex(null);
                        }}
                        className="block w-full text-left px-4 py-2 hover:bg-[#f1f1f3] text-[#686868] text-[13px]"
                      >
                        View Agent
                      </button>
                      <button
                        type="button"
                        onClick={() => openAssignModal(agent.agentUserId)}
                        className="block w-full text-left px-4 py-2 hover:bg-[#f1f1f3] text-[#686868] text-[13px]"
                      >
                        Assign agent to farmer
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
            {!isLoading && displayAgents.length === 0 && (
              <div className="p-8 text-center text-[#686868] text-[13px]">No agents found</div>
            )}
          </div>
        </div>

        <div className="lg:hidden space-y-4 p-4">
          {isLoading && (
            <div className="p-8 text-center text-[#686868] text-[13px]">Loading...</div>
          )}
          {!isLoading && displayAgents.length > 0 && displayAgents.map((agent, index) => (
            <div key={agent.agentUserId || index} className="bg-white border border-[#e4e4e6] rounded-[12px] p-4">
              <div className="flex items-center justify-between mb-4">
                <span className="text-[#686868] text-[14px] font-medium">#{getSerialNumber(index)}</span>
                <button
                  type="button"
                  onClick={() => void navigate(`/membership/agents/view-agent/${agent.agentUserId}`)}
                  className="bg-[#ffffff] rounded-[8px] px-[12px] py-[10px] border border-[#e4e4e6] transition-colors"
                >
                  <Eye className="w-4 h-4 text-[#7A7A7A]" />
                </button>
              </div>
              <div className="space-y-3">
                <div className="flex justify-between border-b border-[#efeff3] pb-2">
                  <span className="text-[#686868] text-[13px]">Agent ID:</span>
                  <span className="text-[#686868] text-[13px] font-medium">{formatAgentId(agent.agentUserId)}</span>
                </div>
                <div className="flex justify-between border-b border-[#efeff3] pb-2">
                  <span className="text-[#686868] text-[13px]">Agent Name:</span>
                  <span className="text-[#686868] text-[13px] font-medium">{agent.agentName}</span>
                </div>
                <div className="flex justify-between border-b border-[#efeff3] pb-2">
                  <span className="text-[#686868] text-[13px]">Phone:</span>
                  <span className="text-[#686868] text-[13px] font-medium">{agent.phoneNumber}</span>
                </div>
                <div className="flex justify-between border-b border-[#efeff3] pb-2">
                  <span className="text-[#686868] text-[13px]">Assigned Farmers:</span>
                  <span className="text-[#686868] text-[13px] font-medium">{agent.totalAssignedFarmers}</span>
                </div>
                <div className="flex justify-between border-b border-[#efeff3] pb-2">
                  <span className="text-[#686868] text-[13px]">Status:</span>
                  <span className={`text-[13px] px-[12px] py-[2px] rounded-full ${(agent.status ?? '').toLowerCase() === 'active' ? 'text-[#16A34A] bg-[#d1fae5]' : 'text-[#6A6A6A] bg-[#E9E9E9]'}`}>
                    {agent.status === 'Active' ? '• Active' : agent.status}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#686868] text-[13px]">Date added:</span>
                  <span className="text-[#686868] text-[13px] font-medium">{formatDate(agent.dateAdded)}</span>
                </div>
                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => void navigate(`/membership/agents/view-agent/${agent.agentUserId}`)}
                    className="flex-1 py-2 border border-[#e4e4e6] rounded-[8px] text-[#686868] text-[13px] font-medium"
                  >
                    View Agent
                  </button>
                  <button
                    type="button"
                    onClick={() => openAssignModal(agent.agentUserId)}
                    className="flex-1 py-2 border border-[#e4e4e6] rounded-[8px] text-[#686868] text-[13px] font-medium"
                  >
                    Assign to farmer
                  </button>
                </div>
              </div>
            </div>
          ))}
          {!isLoading && displayAgents.length === 0 && (
            <div className="p-8 text-center text-[#686868] text-[13px]">No agents found</div>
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

      {businessCode && (
        <AddAgentDrawer
          isOpen={isAddAgentDrawerOpen}
          onClose={() => setIsAddAgentDrawerOpen(false)}
          onSuccess={() => {
            setIsAddAgentDrawerOpen(false);
            void getAgents();
          }}
          businessCode={businessCode}
        />
      )}

      {businessCode && (
        <AssignAgentToFarmerModal
          isOpen={isAssignModalOpen}
          onClose={() => {
            setIsAssignModalOpen(false);
            setAssignAgentUserId(null);
          }}
          onSuccess={() => {
            setIsAssignModalOpen(false);
            setAssignAgentUserId(null);
            void getAgents();
          }}
          businessCode={businessCode}
          preselectedAgentUserId={assignAgentUserId ?? undefined}
        />
      )}
    </div>
  );
};

export default MembershipAgentsList;
