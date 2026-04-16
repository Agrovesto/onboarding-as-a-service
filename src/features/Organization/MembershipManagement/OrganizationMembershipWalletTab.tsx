import type { GetOrganizationMembershipsResponse } from '@/services/organization/type';

interface OrganizationMembershipWalletTabProps {
  membership: GetOrganizationMembershipsResponse['data'][number];
}

const currencyFormatter = new Intl.NumberFormat('en-NG', {
  style: 'currency',
  currency: 'NGN',
  maximumFractionDigits: 0,
});

const OrganizationMembershipWalletTab = ({ membership }: OrganizationMembershipWalletTabProps) => {
  return (
    <div className="grid grid-cols-1 gap-4 p-4 md:grid-cols-3">
      <WalletCard title="Current Wallet Balance" value={currencyFormatter.format(membership.walletBalance)} />
      <WalletCard title="Total Input Received" value={currencyFormatter.format(membership.totalInputReceived)} />
      <WalletCard title="Total Recovery Amount" value={currencyFormatter.format(membership.recoveryAmount)} />
    </div>
  );
};

const WalletCard = ({ title, value }: { title: string; value: string }) => (
  <div className="rounded-[16px] border border-[#e4e4e6] bg-white p-5">
    <p className="text-[13px] text-[#686868]">{title}</p>
    <p className="mt-2 text-[20px] font-semibold leading-none text-[#1e1e1e]">{value}</p>
  </div>
);

export default OrganizationMembershipWalletTab;
