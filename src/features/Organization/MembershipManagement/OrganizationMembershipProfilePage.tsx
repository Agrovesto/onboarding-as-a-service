import { User, Warehouse, PlusCircle, Upload } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams, useParams } from 'react-router-dom';

import AssignAgentToMembershipDrawer from './AssignAgentToMembershipDrawer';
import AssignFarmersToMembershipDrawer from './AssignFarmerToMembershipDrawer';
import OrganizationMembershipAgentsTab from './OrganizationMembershipAgentsTab';
import OrganizationMembershipFinancingBreakdownTab from './OrganizationMembershipFinancingBreakdownTab';

import { UserGroup03Icon } from '@/components/iconSvgs';
import BulkUploadAgentsModal from '@/components/membership/BulkUploadAgentsModal';
import BulkUploadModal from '@/components/membership/BulkUploadModal';
import OrganizationMembershipFarmersTab from '@/features/Organization/MembershipManagement/OrganizationMembershipFarmersTab';
import OrganizationMembershipOverviewTab from '@/features/Organization/MembershipManagement/OrganizationMembershipOverviewTab';
import { useAppSelector } from '@/hooks';
import { getOrganizationMembershipOverview, getOrganizationMemberships } from '@/services/organization';
import type {
  GetOrganizationMembershipOverviewResponse,
  GetOrganizationMembershipsResponse,
} from '@/services/organization/type';
import { selectBusinessCode } from '@/states/slices/businessReducer';



type MembershipTab = 'overview' | 'agents' | 'farmers' | 'financing';

const OrganizationMembershipProfilePage = () => {
  const businessCode = useAppSelector(selectBusinessCode);
  const { membershipUserId } = useParams<{ membershipUserId: string }>();
  const [searchParams] = useSearchParams();
  const membershipId = searchParams.get('Id');
  
  const [activeTab, setActiveTab] = useState<MembershipTab>('overview');
  const [membership, setMembership] = useState<GetOrganizationMembershipsResponse['data'][number] | null>(null);
  const [overview, setOverview] = useState<GetOrganizationMembershipOverviewResponse['data'] | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [isAssignAgentOpen, setIsAssignAgentOpen] = useState<boolean>(false);
  const [isAssignFarmerOpen, setIsAssignFarmerOpen] = useState<boolean>(false);
  const [isBulkUploadOpen, setIsBulkUploadOpen] = useState<boolean>(false);
  const [isAgentBulkUploadOpen, setIsAgentBulkUploadOpen] = useState<boolean>(false);


  const loadData = useCallback(async (): Promise<void> => {
    if (!businessCode || !membershipUserId) return;
    setLoading(true);
    try {
      const overviewPromise = getOrganizationMembershipOverview({ businessCode });

      let selected: GetOrganizationMembershipsResponse['data'][number] | null = null;
      let pageNumber = 1;
      let totalPages = 1;
      const pageSize = 10;

      do {
        const membershipsResponse = await getOrganizationMemberships({
          businessCode,
          pageNumber,
          pageSize,
        });
        const rows = Array.isArray(membershipsResponse.data) ? membershipsResponse.data : [];
        selected =
          rows.find((row) => {
            if (row.userId === membershipUserId) return true;
            if (!membershipId) return false;
            return String(row.id) === String(membershipId);
          }) ?? null;
        totalPages =
          typeof membershipsResponse.totalPages === 'number' && membershipsResponse.totalPages > 0
            ? membershipsResponse.totalPages
            : 1;
        pageNumber += 1;
      } while (selected == null && pageNumber <= totalPages);

      const overviewResponse = await overviewPromise;
      setMembership(selected);
      setOverview(overviewResponse.succeeded ? overviewResponse.data : null);
    } catch (error) {
      console.error('Failed to fetch organization membership profile', error);
      setMembership(null);
      setOverview(null);
    } finally {
      setLoading(false);
    }
  }, [businessCode, membershipUserId, membershipId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const content = useMemo(() => {
    if (!membership || !businessCode) return null;
    if (activeTab === 'overview') {
      return <OrganizationMembershipOverviewTab membership={membership} overview={overview} />;
    }
    if (activeTab === 'farmers') {
      return <OrganizationMembershipFarmersTab businessCode={businessCode} membership={membership} />;
    }
    if (activeTab === 'agents') {
      return <OrganizationMembershipAgentsTab businessCode={businessCode} membership={membership} />;
    }
    // TODO: Implement the financing breakdown tab when the API is ready
    return <OrganizationMembershipFinancingBreakdownTab packages={[]} />;
  }, [activeTab, membership, overview, businessCode]);

  if (loading) {
    return (
      <div className="w-full p-4">
        <div className="rounded-[16px] border border-[#e4e4e6] bg-white p-8 text-center text-[13px] text-[#686868]">
          Loading membership profile...
        </div>
      </div>
    );
  }

  if (!membership) {
    return (
      <div className="w-full p-4">
        <div className="rounded-[16px] border border-[#e4e4e6] bg-white p-8 text-center text-[13px] text-[#686868]">
          Membership not found.
        </div>
      </div>
    );
  }

  return (
    <div className="w-full xp-6">
      {/* Breadcrumb Navigation */}
      <div className="mb-6 flex items-center gap-2 text-[14px] p-6">
        <Link to="/organization/membership" className="text-[#686868] hover:text-[#059669]">
          Membership
        </Link>
        <span className="text-[#686868]">&gt;</span>
        <span className="font-medium text-[#059669]">{membership.name}</span>
      </div>

      {/* Top Details Card */}
      <div className="mb-6 rounded-[16px] border border-[#E4E4E6] bg-white p-4 shadow-[0px_1px_4px_2px_rgba(0,0,0,0.02)] m-4">
        <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#f4f4f5]">
              <User className="h-7 w-7 text-[#71717a]" />
            </div>
            <div>
              <span className="text-[13px] text-[#71717a]">{membership.userId}</span>
              <h1 className="text-[20px] font-semibold text-[#18181b]">{membership.name}</h1>

              <div className="mt-4 flex flex-wrap items-center gap-8">
                <div>
                  <p className="text-[12px] text-[#71717a]">Status</p>
                  <span className="mt-1 inline-block rounded-full bg-[#ecfdf5] px-3 py-0.5 text-[12px] font-medium text-[#10b981]">
                    -- {/* //TODO: Add membership status */}
                  </span>
                </div>
                <div>
                  <p className="text-[12px] text-[#71717a]">Membership Type</p>
                  <p className="mt-1 text-[14px] font-medium text-[#18181b]">
                    {membership.membershipType ?? 'Association'}
                  </p>
                </div>
                <div>
                  <p className="text-[12px] text-[#71717a]">Date created</p>
                  <p className="mt-1 text-[14px] font-medium text-[#18181b]">
                    -- {/* //TODO: Replace with actual date */}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="flex items-center gap-2 rounded-xl border border-[#e4e4e6] bg-white px-4 py-2.5 text-[14px] font-medium text-[#686868] shadow-sm hover:bg-gray-50"
            >
              <Warehouse className="h-4 w-4 text-[#686868]" />
              Assign Warehouse
            </button>
            <button
              type="button"
              onClick={() => setIsAssignAgentOpen(true)}
              className="flex items-center gap-2 rounded-xl border border-[#e4e4e6] bg-white px-4 py-2.5 text-[14px] font-medium text-[#686868] shadow-sm hover:bg-gray-50"
            >
              <UserGroup03Icon color="#686868" width={16} height={16} />
              Assign Agent
            </button>
          </div>
        </div>
      </div>

      {/* Navigation Tabs Header */}
      <div className="flex h-14 items-center justify-between border-y border-[#e4e4e6] px-4">
        <div className="flex h-full items-end gap-6">
          <TabButton active={activeTab === 'overview'} onClick={() => setActiveTab('overview')} label="Overview" />
          <TabButton active={activeTab === 'agents'} onClick={() => setActiveTab('agents')} label="Agents" />
          <TabButton active={activeTab === 'farmers'} onClick={() => setActiveTab('farmers')} label="Farmers" />
          <TabButton active={activeTab === 'financing'} onClick={() => setActiveTab('financing')} label="Financing Breakdown" />
        </div>

        {/* Tab Specific Action Buttons - Fixed height container prevents layout flicker */}
        <div className="flex h-12 items-center gap-3 py-4">
          {activeTab === 'agents' && (
            <>
              <button
                type="button"
                onClick={() => setIsAgentBulkUploadOpen(true)}
                className="inline-flex items-center gap-2 rounded-[14px] border border-[#e4e4e6] bg-white px-4 py-2 text-[14px] text-[#686868] hover:bg-[#f9fafb]"
              >
                <Upload className="h-4 w-4" />
                Bulk upload
              </button>
              <button
                type="button"
                onClick={() => setIsAssignAgentOpen(true)}
                className="inline-flex items-center gap-2 rounded-[14px] border border-[#059669] bg-[#059669] px-4 py-2 text-[14px] text-white shadow-[0px_1px_2px_0px_rgba(12,156,111,0.48)] hover:bg-[#047857]"
              >
                <PlusCircle className="h-4 w-4" />
                Assign Agent
              </button>
            </>
          )}

          {activeTab === 'farmers' && (
            <>
              <button
                type="button"
                onClick={() => setIsBulkUploadOpen(true)}
                className="inline-flex items-center gap-2 rounded-[14px] border border-[#e4e4e6] bg-white px-4 py-2 text-[14px] text-[#686868] hover:bg-[#f9fafb]"
              >
                <Upload className="h-4 w-4" />
                Bulk upload
              </button>
              <button
                type="button"
                onClick={() => setIsAssignFarmerOpen(true)}
                className="inline-flex items-center gap-2 rounded-[14px] border border-[#059669] bg-[#059669] px-4 py-2 text-[14px] text-white shadow-[0px_1px_2px_0px_rgba(12,156,111,0.48)] hover:bg-[#047857]"
              >
                <PlusCircle className="h-4 w-4" />
                Assign Farmer
              </button>
            </>
          )}
        </div>
      </div>

      {/* Main Tab Content */}
      <div className="p-4"> {content} </div>

      {/* Drawer: Assign Agent */}
      <AssignAgentToMembershipDrawer
        isOpen={isAssignAgentOpen}
        onClose={() => setIsAssignAgentOpen(false)}
        onSuccess={() => {
          setIsAssignAgentOpen(false);
          void loadData();
        }}
        businessCode={businessCode ?? ''}
        membershipId={membership.id}
      />

      {/* Drawer: Assign Farmer */}
      <AssignFarmersToMembershipDrawer
        isOpen={isAssignFarmerOpen}
        onClose={() => setIsAssignFarmerOpen(false)}
        onSuccess={() => {
          setIsAssignFarmerOpen(false);
          void loadData();
        }}
        businessCode={businessCode ?? ''}
        membershipId={membership.id}
      />

      {/* Bulk Upload Modal */}
      <BulkUploadAgentsModal
        isOpen={isBulkUploadOpen}
        onClose={() => setIsBulkUploadOpen(false)}
        onSuccess={() => {
          setIsBulkUploadOpen(false);
          void loadData();
        }}
        businessCode={businessCode ?? ''}
        membershipIds={[String(membership.id)]}
        useOrganizationAgentEndpoint
      />

      <BulkUploadModal
        isOpen={isAgentBulkUploadOpen}
        onClose={() => setIsAgentBulkUploadOpen(false)}
        onSuccess={() => {
          setIsAgentBulkUploadOpen(false);
          void loadData();
        }}
        businessCode={businessCode ?? ''}
        membershipIds={[String(membership.id)]}
      />

    </div>
  );
};

interface TabButtonProps {
  active: boolean;
  onClick: () => void;
  label: string;
}

const TabButton = ({ active, onClick, label }: TabButtonProps) => (
  <button
    type="button"
    onClick={onClick}
    className={`h-full text-[14px] font-medium transition-colors ${
      active ? 'border-b-2 border-[#059669] text-[#059669]' : 'text-[#71717a] hover:text-[#18181b]'
    }`}
  >
    {label}
  </button>
);

export default OrganizationMembershipProfilePage;