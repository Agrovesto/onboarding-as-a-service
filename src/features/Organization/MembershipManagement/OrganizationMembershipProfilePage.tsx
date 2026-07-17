import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams, useParams } from 'react-router-dom';

import OrganizationMembershipFarmersTab from '@/features/Organization/MembershipManagement/OrganizationMembershipFarmersTab';
import OrganizationMembershipOverviewTab from '@/features/Organization/MembershipManagement/OrganizationMembershipOverviewTab';
import OrganizationMembershipWalletTab from '@/features/Organization/MembershipManagement/OrganizationMembershipWalletTab';
import { useAppSelector } from '@/hooks';
import { getOrganizationMembershipOverview, getOrganizationMemberships } from '@/services/organization';
import type {
  GetOrganizationMembershipOverviewResponse,
  GetOrganizationMembershipsResponse,
} from '@/services/organization/type';
import { selectBusinessCode } from '@/states/slices/businessReducer';

type MembershipTab = 'overview' | 'farmers' | 'wallet';

const OrganizationMembershipProfilePage = () => {
  const businessCode = useAppSelector(selectBusinessCode);
  const { membershipUserId } = useParams<{ membershipUserId: string }>();
  const [searchParams] = useSearchParams();
  const membershipId = searchParams.get('Id');
  const [activeTab, setActiveTab] = useState<MembershipTab>('overview');
  const [membership, setMembership] = useState<GetOrganizationMembershipsResponse['data'][number] | null>(null);
  const [overview, setOverview] = useState<GetOrganizationMembershipOverviewResponse['data'] | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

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
    return <OrganizationMembershipWalletTab membership={membership} />;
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
    <div className="w-full p-4">
      <div className="mb-4 border-b border-[#e4e4e6] pb-4 text-[16px]">
        <Link to="/organization/membership" className="text-[#686868] hover:text-[#059669]">
          Memberships
        </Link>
        <span className="px-2 text-[#686868]">{'>'}</span>
        <span className="font-medium text-[#059669]">{membership.name}</span>
      </div>
      <div className="mb-4 flex items-center gap-3 border-b border-[#e4e4e6]">
        <TabButton active={activeTab === 'overview'} onClick={() => setActiveTab('overview')} label="Overview" />
        <TabButton active={activeTab === 'farmers'} onClick={() => setActiveTab('farmers')} label="Farmers" />
        <TabButton active={activeTab === 'wallet'} onClick={() => setActiveTab('wallet')} label="Wallet" />
      </div>
      {content}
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
    className={`px-4 py-2 text-[16px] font-medium ${
      active ? 'border-b-2 border-[#059669] text-[#059669]' : 'text-[#989898]'
    }`}
  >
    {label}
  </button>
);

export default OrganizationMembershipProfilePage;
