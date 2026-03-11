import { Eye, UserPlus } from 'lucide-react';
import moment from 'moment';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Link, useNavigate, useParams } from 'react-router-dom';

import { Farms_Icon, People_Icon, Total_Farmers_Icon, Total_Farmsize_Icon } from '@/assets/images';
import StatCard from '@/components/dashboard/StatCard';
import AssignAgentToFarmerModal from '@/components/membership/AssignAgentToFarmerModal';
import { useAppSelector } from '@/hooks';
import {
  getMembershipAgentDetails,
  getMembershipAgentFarmers,
} from '@/services/membership';
import type {
  MembershipAgentDetailsResponse,
  MembershipAgentFarmerListItem,
} from '@/services/membership/type';
import { selectBusinessCode } from '@/states/slices/businessReducer';

interface AgentFarmerRow {
  id: number;
  farmerUserId: string;
  fullName: string;
  totalFarms: number;
  totalFarmSizeHectares: number;
  dateAdded?: string;
}

const formatAgentId = (id: string | number | undefined): string => {
  if (!id) return 'AGV-000000';
  const idStr = String(id);
  const padded = idStr.slice(-6).padStart(6, '0');
  return `AGV-${padded}`;
};

const ViewMembershipAgent = () => {
  const { agentUserId } = useParams<{ agentUserId: string }>();
  const navigate = useNavigate();
  const businessCode = useAppSelector(selectBusinessCode);
  const [agentDetails, setAgentDetails] = useState<MembershipAgentDetailsResponse['data'] | null>(null);
  const [farmers, setFarmers] = useState<AgentFarmerRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingFarmers, setIsLoadingFarmers] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'farmers'>('overview');
  const [pageNumber, setPageNumber] = useState(1);
  const [pageSize] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);

  const fetchAgentDetails = useCallback(async () => {
    if (!businessCode || !agentUserId) return;
    setIsLoading(true);
    try {
      const response = await getMembershipAgentDetails({
        userId: agentUserId,
        businessCode,
      });
      setAgentDetails(response.data);
    } catch (error) {
      console.error('Error fetching agent details:', error);
      toast.error('Failed to load agent details');
      setAgentDetails(null);
    } finally {
      setIsLoading(false);
    }
  }, [businessCode, agentUserId]);

  const fetchAgentFarmers = useCallback(async () => {
    if (!businessCode || !agentUserId || activeTab !== 'farmers') return;
    setIsLoadingFarmers(true);
    try {
      const response = await getMembershipAgentFarmers({
        userId: agentUserId,
        businessCode,
        pageNumber,
        pageSize,
      });
      const raw = response as unknown as MembershipAgentFarmerListItem;
      const rows: AgentFarmerRow[] = raw.data.map((f) => ({
        id: f.id,
        farmerUserId: f.farmerUserId,
        fullName: f.fullName,
        totalFarms: f.totalFarms,
        totalFarmSizeHectares: f.totalFarmSizeHectares,
        dateAdded: f.dateAdded,
      }));
      setFarmers(rows);
      setTotalPages(raw.totalPages);
    } catch (error) {
      console.error('Error fetching agent farmers:', error);
      toast.error('Failed to load farmers');
      setFarmers([]);
    } finally {
      setIsLoadingFarmers(false);
    }
  }, [businessCode, agentUserId, activeTab, pageNumber, pageSize]);

  useEffect(() => {
    void fetchAgentDetails();
  }, [fetchAgentDetails]);

  useEffect(() => {
    void fetchAgentFarmers();
  }, [fetchAgentFarmers]);

  const formatDate = (dateString: string | undefined): string => {
    if (!dateString) return 'N/A';
    return moment(dateString).format('DD MMM YYYY');
  };

  const handlePageChange = (page: number) => {
    if (page < 1 || page > totalPages) return;
    setPageNumber(page);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-[#059669]" />
      </div>
    );
  }

  if (!agentDetails) {
    return (
      <div className="p-6">
        <div className="bg-white border border-[#e4e4e6] rounded-[16px] p-12 text-center">
          <p className="text-[#686868] text-[14px]">Agent not found</p>
          <Link to="/membership/agents" className="text-[#059669] text-[14px] font-medium hover:underline mt-2 inline-block">
            Back to Agents
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full">
      <div className="mb-4 border-b border-[#e4e4e6] p-4">
        <div className="flex items-center gap-2 text-[16px]">
          <Link to="/membership/agents" className="text-[#686868] hover:text-[#059669]">
            Agent
          </Link>
          <span className="text-[#686868] font-medium">&gt;</span>
          <span className="text-[#059669] font-medium">{agentDetails.fullName}</span>
        </div>
      </div>

      <div className="mb-6 border-b border-[#e4e4e6] px-4">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className={`px-4 py-3 text-[16px] font-medium transition-colors border-b-2 ${activeTab === 'overview'
              ? 'text-[#059669] border-[#059669]'
              : 'text-[#989898] border-transparent'
              }`}
          >
            Overview
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('farmers')}
            className={`px-4 py-3 text-[16px] font-medium transition-colors border-b-2 ${activeTab === 'farmers'
              ? 'text-[#059669] border-[#059669]'
              : 'text-[#989898] border-transparent'
              }`}
          >
            Farmers
          </button>
        </div>
      </div>

      {activeTab === 'overview' && (
        <div className="space-y-6 p-4 lg:mb-0 mb-20">
          <div className="bg-white border border-[#e4e4e6] rounded-[16px] p-6">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div className="flex items-center gap-6">
                <div className="h-24 w-24 rounded-full bg-[#EFEFF3] flex items-center justify-center border-2 border-white">
                  <span className="text-[#686868] text-[32px] font-medium">
                    {agentDetails.fullName.charAt(0) ?? 'A'}
                  </span>
                </div>
                <div>
                  <p className="text-[#686868] text-[13px] mb-1">
                    {formatAgentId(agentDetails.agentUserId)}
                  </p>
                  <h2 className="text-[#1e1e1e] text-[20px] font-semibold mb-2">
                    {agentDetails.fullName}
                  </h2>
                  <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-[13px] font-medium ${agentDetails.status.toLowerCase() === 'active' ? 'bg-[#d1fae5] text-[#059669]' : 'bg-[#E9E9E9] text-[#6A6A6A]'}`}>
                    <span className="w-1.5 h-1.5 rounded-full bg-current" />
                    {agentDetails.status ?? 'N/A'}
                  </span>
                  <p className="text-[#686868] text-[13px] mt-2">
                    Date Registered: {formatDate(agentDetails.dateRegistered)}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white border border-[#e4e4e6] rounded-[16px]">
            <div className="rounded-t-[16px] bg-[#f8f8f8] px-4 py-3 border-b border-[#e4e4e6]">
              <h3 className="text-[#1e1e1e] text-[16px] font-semibold">Personal Information</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-6">
              <div>
                <p className="text-[#686868] text-[16px] mb-1">Phone Number</p>
                <p className="text-[#1e1e1e] text-[14px] font-medium">{agentDetails.phoneNumber ?? 'N/A'}</p>
              </div>
              <div>
                <p className="text-[#686868] text-[16px] mb-1">Email Address</p>
                <p className="text-[#1e1e1e] text-[14px] font-medium">{agentDetails.email ?? 'N/A'}</p>
              </div>
            </div>
          </div>

          <div className="bg-white border border-[#e4e4e6] rounded-[16px]">
            <div className="rounded-t-[16px] bg-[#f8f8f8] px-4 py-3 border-b border-[#e4e4e6]">
              <h3 className="text-[#1e1e1e] text-[16px] font-semibold">Location</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-6">
              <div>
                <p className="text-[#686868] text-[16px] mb-1">State</p>
                <p className="text-[#1e1e1e] text-[14px] font-medium">{agentDetails.state ?? 'N/A'}</p>
              </div>
              <div>
                <p className="text-[#686868] text-[16px] mb-1">Community / Location</p>
                <p className="text-[#1e1e1e] text-[14px] font-medium">{agentDetails.communityName ?? 'N/A'}</p>
              </div>
            </div>
          </div>

          <div className="border-y border-[#e4e4e6] px-4 py-3">
            <h3 className="text-[#989898] text-[14px] font-medium">
              Snapshot of farmers and farms under this agent.
            </h3>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              title="Total Memberships"
              value={agentDetails.totalMemberships ?? 0}
              icon={<img src={People_Icon} alt="Memberships" className="w-6 h-6" />}
            />
            <StatCard
              title="Total Farmers"
              value={agentDetails.totalFarmers ?? 0}
              icon={<img src={Total_Farmers_Icon} alt="Farmers" className="w-6 h-6" />}
            />
            <StatCard
              title="Total Farm Size"
              value={`${agentDetails.totalFarmSize ?? 0} ha`}
              icon={<img src={Total_Farmsize_Icon} alt="Farm Size" className="w-6 h-6" />}
            />
            <StatCard
              title="Farms"
              value={agentDetails.farms ?? 0}
              icon={<img src={Farms_Icon} alt="Farms" className="w-6 h-6" />}
            />
          </div>
        </div>
      )}

      {activeTab === 'farmers' && (
        <div className="space-y-4 p-4 lg:mb-0 mb-20">
          <div className="flex justify-end mb-2">
            <button
              type="button"
              onClick={() => setIsAssignModalOpen(true)}
              className="flex items-center gap-2 px-4 py-2 bg-[#059669] text-white rounded-[12px] text-[14px] font-medium hover:bg-[#047857]"
            >
              <UserPlus className="w-4 h-4" />
              Assign agent to farmer
            </button>
          </div>
          {isLoadingFarmers && (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-[#059669]" />
            </div>
          )}
          {!isLoadingFarmers && farmers.length === 0 && (
            <div className="bg-white border border-[#e4e4e6] rounded-[16px] p-12 text-center">
              <p className="text-[#686868] text-[14px]">No farmers found under this agent.</p>
            </div>
          )}
          {!isLoadingFarmers && farmers.length > 0 && (
            <div className="bg-white overflow-hidden px-4">
              <div className="hidden lg:block">
                <div className="bg-[#fafafa] border rounded-[12px] border-[#e4e4e6] grid grid-cols-7 items-center">
                  <div className="px-4 py-[10px] text-left"><span className="text-[#686868] text-[13px]">S/n</span></div>
                  <div className="px-4 py-[10px] text-left"><span className="text-[#686868] text-[13px]">Farmer Name</span></div>
                  <div className="px-4 py-[10px] text-left"><span className="text-[#686868] text-[13px]">Farmer ID</span></div>
                  <div className="px-4 py-[10px] text-left"><span className="text-[#686868] text-[13px]">Level</span></div>
                  <div className="px-4 py-[10px] text-left"><span className="text-[#686868] text-[13px]">Farms</span></div>
                  <div className="px-4 py-[10px] text-left"><span className="text-[#686868] text-[13px]">Land Size (ha)</span></div>
                  <div className="px-4 py-[10px] text-left"><span className="text-[#686868] text-[13px]">Action</span></div>
                </div>
                <div className="divide-y divide-[#efeff3]">
                  {farmers.map((farmer, index) => (
                    <div
                      key={farmer.id ?? index}
                      className="grid grid-cols-7 items-center hover:bg-[#fafafa] transition-colors"
                    >
                      <div className="px-4 py-[14px] text-left"><span className="text-[#686868] text-[13px]">{(pageNumber - 1) * pageSize + index + 1}</span></div>
                      <div className="px-4 py-[14px] text-left"><span className="text-[#686868] text-[13px]">{farmer.fullName}</span></div>
                      <div className="px-4 py-[14px] text-left"><span className="text-[#686868] text-[13px] break-words">{farmer.farmerUserId || 'N/A'}</span></div>
                      <div className="px-4 py-[14px] text-left"><span className="text-[#686868] text-[13px]">Level 1</span></div>
                      <div className="px-4 py-[14px] text-left"><span className="text-[#686868] text-[13px]">{farmer.totalFarms}</span></div>
                      <div className="px-4 py-[14px] text-left"><span className="text-[#686868] text-[13px]">{farmer.totalFarmSizeHectares ?? 'N/A'}</span></div>
                      <div className="px-4 py-[13px]">
                        <button
                          type="button"
                          onClick={() => void navigate(`/membership/farmers/view-farmer/${farmer.farmerUserId}?Id=${farmer.id}`, { state: { activeTab: 'overview' } })}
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
              <div className="lg:hidden space-y-4 p-4">
                {farmers.map((farmer, index) => (
                  <div key={farmer.id ?? index} className="bg-white border border-[#e4e4e6] rounded-[12px] p-4">
                    <div className="space-y-3">
                      <div className="flex justify-between"><span className="text-[#686868] text-[13px]">S/n</span><span className="text-[#1e1e1e] text-[13px] font-medium">{(pageNumber - 1) * pageSize + index + 1}</span></div>
                      <div className="flex justify-between"><span className="text-[#686868] text-[13px]">Farmer Name</span><span className="text-[#1e1e1e] text-[13px] font-medium">{farmer.fullName}</span></div>
                      <div className="flex justify-between"><span className="text-[#686868] text-[13px]">Farmer ID</span><span className="text-[#686868] text-[13px]">{farmer.farmerUserId || 'N/A'}</span></div>
                      <div className="flex justify-between"><span className="text-[#686868] text-[13px]">Farms</span><span className="text-[#686868] text-[13px]">{farmer.totalFarms}</span></div>
                      <div className="flex justify-between"><span className="text-[#686868] text-[13px]">Land Size (ha)</span><span className="text-[#686868] text-[13px]">{farmer.totalFarmSizeHectares ?? 'N/A'}</span></div>
                      <div className="flex justify-end pt-2">
                        <button
                          type="button"
                          onClick={() => void navigate(`/membership/farmers/view-farmer/${farmer.farmerUserId}?Id=${farmer.id}`, { state: { activeTab: 'overview' } })}
                          className="bg-white border border-[#e8e8e8] rounded-[12px] px-3 py-[10px] hover:bg-[#f1f1f3] flex items-center gap-2"
                        >
                          <Eye className="w-4 h-4 text-[#686868]" />
                          <span className="text-[#686868] text-[13px]">View</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              {totalPages > 1 && (
                <div className="px-6 py-4 border-t border-[#e4e4e6] flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => handlePageChange(pageNumber - 1)}
                    disabled={pageNumber === 1}
                    className="px-4 py-2 border border-[#e4e4e6] rounded-[8px] text-[#686868] text-[14px] font-medium hover:bg-[#f9f9f9] disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Prev
                  </button>
                  <span className="text-[14px] text-[#686868]">Page {pageNumber} of {totalPages}</span>
                  <button
                    type="button"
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

          {businessCode && (
            <AssignAgentToFarmerModal
              isOpen={isAssignModalOpen}
              onClose={() => setIsAssignModalOpen(false)}
              onSuccess={() => {
                setIsAssignModalOpen(false);
                void fetchAgentFarmers();
              }}
              businessCode={businessCode}
              preselectedAgentUserId={agentUserId}
            />
          )}
        </div>
      )}
    </div>
  );
};

export default ViewMembershipAgent;
