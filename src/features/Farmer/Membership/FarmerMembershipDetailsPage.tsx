/* eslint-disable no-nested-ternary */
import { useCallback, useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { Link, useParams } from 'react-router-dom';

import { Farms_Icon, People_Icon } from '@/assets/images';
import StatCard from '@/components/dashboard/StatCard';
import { farmerApis } from '@/services/farmer';
import type { FarmerMembershipDetailsResponse } from '@/services/farmer/type';
import { selectUser } from '@/states/slices/authReducer';
import { selectBusinessCode } from '@/states/slices/businessReducer';

interface MembershipSummary {
  name: string;
  membershipType: string;
  status: string;
  dateCreated: string;
  location: string;
  totalFarmers: number;
  totalFarms: number;
  farmsMapped: number;
}

const FarmerMembershipDetailsPage = () => {
  const { membershipId } = useParams<{ membershipId: string }>();
  const businessCode = useSelector(selectBusinessCode);
  const user = useSelector(selectUser);

  const [summary, setSummary] = useState<MembershipSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const bizCode = businessCode ?? import.meta.env.VITE_BSCD ?? '';

  const fetchDetails = useCallback(async () => {
    if (!bizCode || !user?.id) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const response = await farmerApis.farmerMembershipDetails({
        businessCode: bizCode,
        userId: user.id,
      });

      const api = response as { data?: FarmerMembershipDetailsResponse };
      const payload = api.data;
      const data = payload?.data;

      if (!data) {
        setSummary(null);
      } else {
        const {membership} = data;
        const s = data.summary;
        setSummary({
          name: membership.name,
          membershipType: membership.membershipType,
          status: membership.status,
          dateCreated: membership.dateCreated,
          location: membership.location,
          totalFarmers: s.totalFarmers,
          totalFarms: s.totalFarms,
          farmsMapped: s.farmsMapped,
        });
      }
    } catch (e) {
       
      console.error('Error fetching farmer membership details:', e);
      setError('Unable to load membership details. Please try again.');
      setSummary(null);
    } finally {
      setIsLoading(false);
    }
  }, [bizCode, user?.id]);

  useEffect(() => {
    void fetchDetails();
  }, [fetchDetails]);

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
      <nav className="flex items-center gap-2 text-[13px] text-[#686868] mb-4">
        <Link to="/farmer/memberships" className="hover:text-[#059669]">
          Memberships
        </Link>
        <span>/</span>
        <span className="text-[#1e1e1e] font-medium truncate">
          {summary?.name ?? `Membership ${membershipId ?? ''}`}
        </span>
      </nav>

      <h1 className="text-[#1e1e1e] text-[20px] font-semibold mb-1">
        My Memberships
      </h1>

      <div className="mt-1 border-b border-[#e4e4e6] mb-4">
        <button
          type="button"
          className="px-2 sm:px-4 py-3 text-[13px] font-medium border-b-2 border-[#059669] text-[#059669]"
        >
          Overview
        </button>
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
            onClick={() => void fetchDetails()}
            className="mt-3 text-[#059669] font-medium hover:underline"
          >
            Retry
          </button>
          <Link
            to="/farmer/memberships"
            className="block mt-2 text-[#059669] font-medium hover:underline"
          >
            Back to My Memberships
          </Link>
        </div>
      ) : !summary ? (
        <div className="p-8 text-center text-[#686868] text-[14px] border border-dashed border-[#e4e4e6] rounded-[12px]">
          Membership details not available.
          <div className="mt-3">
            <Link
              to="/farmer/memberships"
              className="text-[#059669] font-medium hover:underline"
            >
              Back to My Memberships
            </Link>
          </div>
        </div>
      ) : (
        <>
          <div className="bg-white border border-[#e4e4e6] rounded-[16px] p-4 mb-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h2 className="text-[#1e1e1e] text-[16px] font-semibold mb-1">
                  {summary.name}
                </h2>
                <p className="text-[#686868] text-[13px]">
                  Membership type: {summary.membershipType || 'Association'}
                </p>
                <p className="text-[#686868] text-[13px] mt-1">
                  Date created:{' '}
                  <span className="font-medium">{summary.dateCreated}</span>
                </p>
                <p className="text-[#686868] text-[13px] mt-1">
                  Location:{' '}
                  <span className="font-medium">
                    {summary.location || 'N/A'}
                  </span>
                </p>
              </div>
              <div className="flex items-center gap-2">
                {renderStatusBadge(summary.status)}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
            <StatCard
              title="Total Farmers"
              value={summary.totalFarmers}
              icon={<img src={People_Icon} alt="Total Farmers" className="" />}
              onSeeMore={undefined}
            />
            <StatCard
              title="Total Farms"
              value={summary.totalFarms}
              icon={<img src={Farms_Icon} alt="Total Farms" className="" />}
              onSeeMore={undefined}
            />
            <StatCard
              title="Farms Mapped"
              value={summary.farmsMapped}
              icon={<img src={Farms_Icon} alt="Farms Mapped" className="" />}
              onSeeMore={undefined}
            />
          </div>
        </>
      )}
    </div>
  );
};

export default FarmerMembershipDetailsPage;

