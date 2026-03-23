/* eslint-disable no-nested-ternary */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';

import { User_Group_Active_Icon } from '@/assets/images';
import { farmerApis } from '@/services/farmer';
import { selectUser } from '@/states/slices/authReducer';
import { selectBusinessCode } from '@/states/slices/businessReducer';

type MembershipStatusFilter = 'all' | 'active' | 'inactive';

interface MembershipListItem {
  id: number;
  name: string;
  type: string;
  status: string;
  dateCreated?: string;
}

function extractMembershipsFromResponse(response: unknown): MembershipListItem[] {
  const envelope = response as {
    data?: unknown;
  };
  const inner = envelope.data;

  let raw: unknown[] = [];
  if (Array.isArray(inner)) {
    raw = inner;
  } else if (inner && typeof inner === 'object' && 'memberships' in inner) {
    const m = (inner as { memberships?: unknown[] }).memberships;
    raw = Array.isArray(m) ? m : [];
  }

  return raw.map((item) => {
    const m = item as {
      id?: number;
      name?: string;
      membershipType?: string;
      status?: string;
      dateCreated?: string;
    };
    return {
      id: m.id ?? 0,
      name: m.name ?? '',
      type: m.membershipType ?? '',
      status: m.status ?? '',
      dateCreated: m.dateCreated,
    };
  });
}

const TABS: { key: MembershipStatusFilter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'active', label: 'Active' },
  { key: 'inactive', label: 'Inactive' },
];

const FarmerMembershipListPage = () => {
  const navigate = useNavigate();
  const businessCode = useSelector(selectBusinessCode);
  const user = useSelector(selectUser);

  const [memberships, setMemberships] = useState<MembershipListItem[]>([]);
  const [activeTab, setActiveTab] = useState<MembershipStatusFilter>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const bizCode = businessCode ?? import.meta.env.VITE_BSCD ?? '';

  const fetchMemberships = useCallback(async () => {
    if (!bizCode || !user?.id) {
      setMemberships([]);
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const response = await farmerApis.farmerMemberships({
        businessCode: bizCode,
        userId: user.id,
        filterBy: 'all',
        pageSize: 50,
        pageNumber: 1,
      });
      const mapped = extractMembershipsFromResponse(response);
      setMemberships(mapped);
    } catch (e) {

      console.error('Error fetching farmer memberships:', e);
      setError('Unable to load memberships. Please try again.');
      setMemberships([]);
    } finally {
      setIsLoading(false);
    }
  }, [bizCode, user?.id]);

  useEffect(() => {
    void fetchMemberships();
  }, [fetchMemberships]);

  const filteredMemberships = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return memberships.filter((m) => {
      const matchesStatus =
        activeTab === 'all'
          ? true
          : activeTab === 'active'
            ? (m.status ?? '').toLowerCase() === 'active'
            : (m.status ?? '').toLowerCase() !== 'active';

      const matchesSearch =
        !term ||
        m.name.toLowerCase().includes(term) ||
        m.type.toLowerCase().includes(term);

      return matchesStatus && matchesSearch;
    });
  }, [memberships, activeTab, searchTerm]);

  const counts = useMemo(() => {
    const total = memberships.length;
    const active = memberships.filter((m) => (m.status ?? '').toLowerCase() === 'active').length;
    const inactive = total - active;
    return { total, active, inactive };
  }, [memberships]);

  const renderStatusBadge = (status: string) => {
    const isActive = (status ?? '').toLowerCase() === 'active';
    const base =
      'inline-flex items-center px-3 py-1 rounded-full text-[12px] font-medium';
    return (
      <span
        className={
          base +
          (isActive
            ? ' bg-[#E8F6ED] text-[#16A34A]'
            : ' bg-[#E9E9E9] text-[#686868]')
        }
      >
        {status || (isActive ? 'Active' : 'Inactive')}
      </span>
    );
  };

  return (
    <div className="w-full p-4 lg:p-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-[#1e1e1e] text-[20px] font-semibold">My Memberships</h1>
          <p className="text-[#686868] text-[13px] mt-1">
            View the groups and associations you belong to.
          </p>
        </div>
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-[260px]">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search memberships"
              className="w-full px-4 py-3 border border-[#e4e4e6] rounded-[12px] text-[13px] text-[#1e1e1e] placeholder:text-[#b9b9b9]"
            />
          </div>
          <button
            type="button"
            className="flex items-center gap-2 px-4 py-3 border border-[#e4e4e6] rounded-[16px] text-[14px] text-[#686868] hover:bg-[#f1f1f3]"
          >
            <span>Date</span>
          </button>
        </div>
      </div>

      <div className="border-b border-[#e4e4e6] mb-4">
        <div className="flex gap-4">
          {TABS.map((tab) => {
            const count =
              tab.key === 'all'
                ? counts.total
                : tab.key === 'active'
                  ? counts.active
                  : counts.inactive;
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`px-2 sm:px-4 py-3 text-[13px] font-medium border-b-2 transition-colors ${isActive
                  ? 'border-[#059669] text-[#059669]'
                  : 'border-transparent text-[#989898] hover:text-[#1e1e1e]'
                  }`}
              >
                {tab.label} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-16">
          <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-[#059669]" />
        </div>
      ) : error ? (
        <div className="p-6 bg-[#fef2f2] border border-[#fecaca] rounded-[12px] text-[#991b1b] text-[14px]">
          <p>{error}</p>
          <button
            type="button"
            onClick={() => void fetchMemberships()}
            className="mt-3 text-[#059669] font-medium hover:underline"
          >
            Retry
          </button>
        </div>
      ) : filteredMemberships.length === 0 ? (
        <div className="p-8 text-center text-[#686868] text-[14px] border border-dashed border-[#e4e4e6] rounded-[12px]">
          No memberships found.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredMemberships.map((membership) => (
            <button
              key={membership.id}
              type="button"
              onClick={() =>
                void navigate(`/farmer/memberships/${membership.id}`)
              }
              className="bg-white border border-[#e4e4e6] rounded-[16px] p-4 text-left hover:shadow-[0px_1px_4px_2px_rgba(0,0,0,0.03)] transition-shadow"
            >
              <div className="flex items-center gap-3 mb-3">
                <div className="w-9 h-9 rounded-full bg-[#f1f1f3] flex items-center justify-center">
                  <img
                    src={User_Group_Active_Icon}
                    alt="Membership"
                    className="w-4 h-4"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[#1e1e1e] text-[14px] font-semibold truncate">
                    {membership.name}
                  </p>
                  <p className="text-[#989898] text-[12px] truncate">
                    Type: {membership.type || 'Community'}
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-between mt-2">
                {renderStatusBadge(membership.status)}
                <span className="text-[13px] text-[#059669] font-medium">
                  View details
                </span>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default FarmerMembershipListPage;

