import { ChevronDown, Search } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';

import Drawer from '@/components/ui/Drawer';
import {
  getMembershipAgents,
  getMembershipFarmers,
  membershipAssignAgentToFarmer,
} from '@/services/membership';
import type { MembershipAgentListItem, MembershipFarmerListItem } from '@/services/membership/type';

interface AssignAgentToFarmerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  businessCode: string;
  /** When set (e.g. from View Agent page), agent dropdown is hidden and this agent is used */
  preselectedAgentUserId?: string;
}

interface AgentOption {
  id: number;
  agentUserId: string;
  agentName: string;
}

interface FarmerOption {
  id: number;
  farmerUserId: string;
  fullName: string;
}

const AssignAgentToFarmerModal = ({
  isOpen,
  onClose,
  onSuccess,
  businessCode,
  preselectedAgentUserId,
}: AssignAgentToFarmerModalProps) => {
  const [agents, setAgents] = useState<AgentOption[]>([]);
  const [farmers, setFarmers] = useState<FarmerOption[]>([]);
  const [selectedAgentUserId, setSelectedAgentUserId] = useState<string>(preselectedAgentUserId ?? '');
  const [selectedFarmerUserId, setSelectedFarmerUserId] = useState<string>('');
  const [agentSearch, setAgentSearch] = useState('');
  const [farmerSearch, setFarmerSearch] = useState('');
  const [isAgentDropdownOpen, setIsAgentDropdownOpen] = useState(false);
  const [isFarmerDropdownOpen, setIsFarmerDropdownOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isFetching, setIsFetching] = useState(false);

  const fetchAgents = useCallback(async () => {
    if (!businessCode) return;
    try {
      const response = await getMembershipAgents({ businessCode });
      const raw = response as unknown as { data?: unknown };
      type RawAgentItem = MembershipAgentListItem['data'][number];
      const inner = raw.data;
      const list: RawAgentItem[] = Array.isArray(inner)
        ? (inner as RawAgentItem[])
        : (inner as { data?: RawAgentItem[] } | undefined)?.data ?? [];
      setAgents(
        list.map((a) => ({
          id: a.id,
          agentUserId: a.agentUserId,
          agentName: a.agentName || 'N/A',
        }))
      );
    } catch (error) {
      console.error('Error fetching agents:', error);
      setAgents([]);
    }
  }, [businessCode]);

  const fetchFarmers = useCallback(async () => {
    if (!businessCode) return;
    try {
      const response = await getMembershipFarmers({ businessCode, pageNumber: 1, pageSize: 100 });
      const list = Array.isArray(response.data) ? response.data : [];
      setFarmers(
        list.map((f: MembershipFarmerListItem) => ({
          id: f.id,
          farmerUserId: f.farmerUserId,
          fullName: f.fullName || 'N/A',
        }))
      );
    } catch (error) {
      console.error('Error fetching farmers:', error);
      setFarmers([]);
    }
  }, [businessCode]);

  useEffect(() => {
    if (isOpen) {
      setIsFetching(true);
      void Promise.all([fetchAgents(), fetchFarmers()]).finally(() => setIsFetching(false));
    }
  }, [isOpen, fetchAgents, fetchFarmers]);

  useEffect(() => {
    if (preselectedAgentUserId) setSelectedAgentUserId(preselectedAgentUserId);
    else if (!isOpen) setSelectedAgentUserId('');
  }, [preselectedAgentUserId, isOpen]);

  useEffect(() => {
    if (!isOpen) {
      setSelectedFarmerUserId('');
      setAgentSearch('');
      setFarmerSearch('');
    }
  }, [isOpen]);

  const filteredAgents = agents.filter((a) =>
    a.agentName.toLowerCase().includes(agentSearch.toLowerCase())
  );
  const filteredFarmers = farmers.filter((f) =>
    f.fullName.toLowerCase().includes(farmerSearch.toLowerCase())
  );

  const selectedAgent = agents.find((a) => a.agentUserId === selectedAgentUserId);
  const selectedFarmer = farmers.find((f) => f.farmerUserId === selectedFarmerUserId);

  const handleAssign = async () => {
    const agentUserId = preselectedAgentUserId ?? selectedAgentUserId;
    if (!agentUserId) {
      toast.error('Please select an agent');
      return;
    }
    if (!selectedFarmerUserId) {
      toast.error('Please select a farmer');
      return;
    }
    if (!businessCode) {
      toast.error('Business code is required');
      return;
    }
    setIsLoading(true);
    try {
      await membershipAssignAgentToFarmer({
        businessCode,
        agentUserId,
        farmerUserId: selectedFarmerUserId,
      });
      toast.success('Agent assigned to farmer successfully');
      onSuccess();
      onClose();
    } catch (error: unknown) {
      const message = error && typeof error === 'object' && 'response' in error && (error as { response?: { data?: { message?: string } } }).response?.data?.message;
      toast.error((message as string) || 'Failed to assign agent to farmer');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Drawer isOpen={isOpen} onClose={onClose}>
      <div className="flex flex-col h-full px-6 pb-8">
        <h2 className="text-[20px] font-semibold text-[#1e1e1e] mb-2">Assign agent to farmer</h2>
        <p className="text-[14px] text-[#686868] mb-6">
          Select an agent and a farmer to link them. The agent will support this farmer under your membership.
        </p>

        {isFetching && (
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-[#059669]" />
          </div>
        )}

        {!isFetching && (
          <div className="space-y-6">
            {!preselectedAgentUserId && (
              <div className="relative">
                <label className="block text-[13px] text-[#686868] mb-1">Agent</label>
                <div
                  className="w-full border border-[#E4E4E6] rounded-[12px] px-3 py-2.5 flex items-center gap-2 cursor-pointer"
                  onClick={() => setIsAgentDropdownOpen(!isAgentDropdownOpen)}
                >
                  <Search className="w-4 h-4 text-[#686868]" />
                  <input
                    type="text"
                    placeholder="Search or select agent..."
                    value={agentSearch ? agentSearch : selectedAgent?.agentName ?? ''}
                    onChange={(e) => { setAgentSearch(e.target.value); setSelectedAgentUserId(''); }}
                    onFocus={() => setIsAgentDropdownOpen(true)}
                    className="flex-1 bg-transparent outline-none text-[14px]"
                  />
                  <ChevronDown className="w-4 h-4 text-[#686868]" />
                </div>
                {isAgentDropdownOpen && (
                  <div className="absolute z-10 w-full mt-1 bg-white border border-[#E4E4E6] rounded-[12px] shadow-lg max-h-48 overflow-auto">
                    {filteredAgents.map((a) => (
                      <button
                        key={a.agentUserId}
                        type="button"
                        onClick={() => {
                          setSelectedAgentUserId(a.agentUserId);
                          setAgentSearch('');
                          setIsAgentDropdownOpen(false);
                        }}
                        className="block w-full text-left px-4 py-2 hover:bg-[#f7f7f7] text-[14px]"
                      >
                        {a.agentName} ({a.agentUserId})
                      </button>
                    ))}
                    {filteredAgents.length === 0 && (
                      <div className="px-4 py-2 text-[#989898] text-[13px]">No agents found</div>
                    )}
                  </div>
                )}
              </div>
            )}

            {preselectedAgentUserId && (
              <div>
                <label className="block text-[13px] text-[#686868] mb-1">Agent</label>
                <p className="text-[14px] font-medium text-[#1e1e1e]">
                  {selectedAgent?.agentName ?? `Agent (${preselectedAgentUserId})`}
                </p>
              </div>
            )}

            <div className="relative">
              <label className="block text-[13px] text-[#686868] mb-1">Farmer</label>
              <div
                className="w-full border border-[#E4E4E6] rounded-[12px] px-3 py-2.5 flex items-center gap-2 cursor-pointer"
                onClick={() => setIsFarmerDropdownOpen(!isFarmerDropdownOpen)}
              >
                <Search className="w-4 h-4 text-[#686868]" />
                <input
                  type="text"
                  placeholder="Search or select farmer..."
                  value={farmerSearch ? farmerSearch : selectedFarmer?.fullName ?? ''}
                  onChange={(e) => { setFarmerSearch(e.target.value); setSelectedFarmerUserId(''); }}
                  onFocus={() => setIsFarmerDropdownOpen(true)}
                  className="flex-1 bg-transparent outline-none text-[14px]"
                />
                <ChevronDown className="w-4 h-4 text-[#686868]" />
              </div>
              {isFarmerDropdownOpen && (
                <div className="absolute z-10 w-full mt-1 bg-white border border-[#E4E4E6] rounded-[12px] shadow-lg max-h-48 overflow-auto">
                  {filteredFarmers.map((f) => (
                    <button
                      key={f.farmerUserId}
                      type="button"
                      onClick={() => {
                        setSelectedFarmerUserId(f.farmerUserId);
                        setFarmerSearch('');
                        setIsFarmerDropdownOpen(false);
                      }}
                      className="block w-full text-left px-4 py-2 hover:bg-[#f7f7f7] text-[14px]"
                    >
                      {f.fullName} ({f.farmerUserId})
                    </button>
                  ))}
                  {filteredFarmers.length === 0 && (
                    <div className="px-4 py-2 text-[#989898] text-[13px]">No farmers found</div>
                  )}
                </div>
              )}
            </div>

            <div className="flex gap-3 mt-8">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-2.5 border border-[#E4E4E6] rounded-[16px] text-[14px] font-medium text-[#686868] hover:bg-[#f9f9f9]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleAssign()}
                disabled={isLoading || !(preselectedAgentUserId ?? selectedAgentUserId) || !selectedFarmerUserId}
                className="flex-1 py-2.5 bg-[#059669] text-white rounded-[16px] text-[14px] font-medium hover:bg-[#047857] disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLoading ? 'Assigning...' : 'Assign'}
              </button>
            </div>
          </div>
        )}
      </div>
    </Drawer>
  );
};

export default AssignAgentToFarmerModal;
