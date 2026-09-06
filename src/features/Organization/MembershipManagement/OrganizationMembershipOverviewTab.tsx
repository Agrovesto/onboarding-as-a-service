import moment from 'moment';

import OverviewCard from '@/components/dashboard/OverviewCard';
import {
  UserGroup02Icon,
  MoneySend01Icon,
  Money02Icon,
} from '@/components/iconSvgs';
import type { GetOrganizationMembershipOverviewResponse, GetOrganizationMembershipsResponse } from '@/services/organization/type';

interface OrganizationMembershipOverviewTabProps {
  membership: GetOrganizationMembershipsResponse['data'][number];
  overview: GetOrganizationMembershipOverviewResponse['data'] | null;
}

interface ProfileField {
  label: string;
  value: string | null | undefined;
}

const formatDate = (dateString: string | undefined | null): string => {
  if (!dateString) return '-';
  const m = moment(dateString);
  return m.isValid() ? m.format('DD MMM YYYY') : dateString;
};

const formatCurrencyCompact = (amount: number | undefined | null): string => {
  if (amount === undefined || amount === null) return '-';
  if (amount >= 1_000_000) {
    return `₦${(amount / 1_000_000).toFixed(1)}M`;
  }
  if (amount >= 1_000) {
    return `₦${(amount / 1_000).toFixed(1)}K`;
  }
  return `₦${amount}`;
};

const InfoField = ({ field }: { field: ProfileField }) => (
  <div>
    <p className="text-[#686868] text-[13px] mb-1">{field.label}</p>
    <p className="text-[#1e1e1e] text-[14px] font-medium">{field.value ? field.value : '-'}</p>
  </div>
);

const InfoCard = ({
  title,
  fields,
  cols = 3,
}: {
  title: string;
  fields: ProfileField[];
  cols?: number;
}) => (
  <div className="bg-white border border-[#e4e4e6] rounded-[16px]">
    <div className="rounded-t-[16px] bg-[#F8F8F8] px-6 py-3 border-b border-[#e4e4e6]">
      <h3 className="text-[#989898] text-sm">{title}</h3>
    </div>
    <div className={`p-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-${cols}`}>
      {fields.map((field) => (
        <InfoField key={field.label} field={field} />
      ))}
    </div>
  </div>
);

const OrganizationMembershipOverviewTab = ({
  membership,
  overview,
}: OrganizationMembershipOverviewTabProps) => {
  // TODO: Add `totalAgents`, `activeFinancing`, and `totalFinanced` to API response type when available
  const totalAgents = (membership as any)?.totalAgents ?? '-';
  const totalFarmers = overview?.totalFarmers ?? membership?.totalFarmers;
  const activeFinancing = (membership as any)?.activeFinancing ?? '-';
  const totalFinanced = (membership as any)?.totalFinanced ?? '-';

  const membershipInfoFields: ProfileField[] = [
    {
      label: 'Registration Number',
      // TODO: Update when registrationNumber field is provided in the membership schema
      value: (membership as any)?.registrationNumber ?? '-',
    },
    {
      label: 'Date Established',
      value: formatDate(membership?.onBoardedOn),
    },
  ];

  const representativeFields: ProfileField[] = [
    {
      label: 'Primary Representative',
      value: membership?.contactPerson ?? '-',
    },
    {
      label: 'Phone Number',
      value: membership?.phoneNumber ?? '-',
    },
    {
      label: 'Email Address',
      // TODO: Update when email field is available on the membership schema (e.g. membership.email or parsed name/email)
      value: (membership as any)?.email ?? '-',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Overview Cards Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <OverviewCard
          title="Total Agents"
          value={totalAgents !== undefined && totalAgents !== null ? totalAgents.toLocaleString() : '-'}
          icon={
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F6EFEA]">
              <UserGroup02Icon color="#AC7F5E" className="w-4 h-4" />
            </div>
          }
        />
        <OverviewCard
          title="Total Farmers"
          value={totalFarmers !== undefined && totalFarmers !== null ? totalFarmers.toLocaleString() : '-'}
          icon={
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F5F6EA]">
              <UserGroup02Icon color="#A3AD2B" className="w-4 h-4" />
            </div>
          }
        />
        <OverviewCard
          title="Active Financing"
          value={activeFinancing !== undefined && activeFinancing !== null ? activeFinancing.toLocaleString() : '-'}
          icon={
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#EDF6EA]">
              <Money02Icon color="#72AC5E" className="w-4 h-4" />
            </div>
          }
        />
        <OverviewCard
          title="Total Financed"
          value={formatCurrencyCompact(totalFinanced)}
          icon={
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#EAF6F1]">
              <MoneySend01Icon color="#5EAC8B" className="w-4 h-4" />
            </div>
          }
        />
      </div>

      {/* Profile Details Cards */}
      <InfoCard title="Membership Information" fields={membershipInfoFields} cols={2} />
      <InfoCard title="Membership Representative" fields={representativeFields} cols={3} />
    </div>
  );
};

export default OrganizationMembershipOverviewTab;