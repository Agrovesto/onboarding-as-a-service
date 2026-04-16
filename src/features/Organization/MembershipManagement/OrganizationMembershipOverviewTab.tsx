import { Cell, Pie, PieChart, BarChart, Bar, ResponsiveContainer, XAxis, YAxis, Tooltip } from 'recharts';

import { Total_Membership_Farmers_Icon, Total_Membership_Input_Disbursed_Icon } from '@/components/iconSvgs';
import type { GetOrganizationMembershipOverviewResponse, GetOrganizationMembershipsResponse } from '@/services/organization/type';

interface OrganizationMembershipOverviewTabProps {
  membership: GetOrganizationMembershipsResponse['data'][number];
  overview: GetOrganizationMembershipOverviewResponse['data'] | null;
}

const numberFormatter = new Intl.NumberFormat('en-NG');
const MONTHS: string[] = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DISTRIBUTION_WEIGHTS: number[] = [16, 11, 7, 9, 6, 11, 13, 9, 11, 4, 8, 5];

const OrganizationMembershipOverviewTab = ({
  membership,
  overview,
}: OrganizationMembershipOverviewTabProps) => {
  const totalFarmers: number = overview?.totalFarmers ?? membership.totalFarmers;
  const verifiedFarmers: number = overview?.totalVerifiedFarmers ?? membership.totalVerifiedFarmers;
  const unverifiedFarmers: number =
    overview?.totalUnverifiedFarmers ?? Math.max(totalFarmers - verifiedFarmers, 0);

  const farmersStatusData: Array<{ name: string; value: number; color: string }> = [
    { name: 'Unverified', value: unverifiedFarmers, color: '#9B9B9B' },
    { name: 'Verified', value: verifiedFarmers, color: '#9BD4B3' },
  ];

  const totalInputDisbursed: number = overview?.totalInputDisbursed ?? membership.totalInputReceived;
  const totalWeight: number = DISTRIBUTION_WEIGHTS.reduce((sum, weight) => sum + weight, 0);
  const monthlyInputData: Array<{ month: string; value: number }> = MONTHS.map((month, index) => ({
    month,
    value: Math.round((totalInputDisbursed * DISTRIBUTION_WEIGHTS[index]) / totalWeight),
  }));

  return (
    <div className="space-y-4 p-4">
      <div className="rounded-[16px] border border-[#e4e4e6] bg-white p-6">
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <h2 className="text-[30px] font-semibold text-[#1e1e1e]">{membership.name}</h2>
            <span className="inline-flex items-center gap-1 rounded-full border border-[#efeff3] bg-white px-3 py-1 text-[12px] text-[#686868]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#16A34A]" />
              Active
            </span>
          </div>
          <div className="grid grid-cols-1 gap-4 text-[14px] text-[#686868] md:grid-cols-5">
            <div>
              <p className="text-[#989898]">Membership type</p>
              <p className="font-medium text-[#1e1e1e]">{membership.membershipType ?? 'N/A'}</p>
            </div>
            <div>
              <p className="text-[#989898]">Leader Name</p>
              <p className="font-medium text-[#1e1e1e]">{membership.contactPerson}</p>
            </div>
            <div>
              <p className="text-[#989898]">Agent</p>
              <p className="font-medium text-[#1e1e1e]">{membership.hasbeenAssignedAgent ? 'Assigned' : 'Not Assigned'}</p>
            </div>
            <div>
              <p className="text-[#989898]">Date created</p>
              <p className="font-medium text-[#1e1e1e]">
                {new Date(membership.onBoardedOn).toLocaleDateString('en-GB', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
                })}
              </p>
            </div>
            <div>
              <p className="text-[#989898]">Location</p>
              <p className="font-medium text-[#1e1e1e]">{membership.state}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="border-y border-[#e4e4e6] px-4 py-3 text-[14px] text-[#989898]">
        Snapshot of farmers and farm mapping progress under this membership.
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-[16px] border border-[#e4e4e6] bg-white p-4">
          <div className="mb-4 flex items-center gap-2">
            <Total_Membership_Farmers_Icon />
            <span className="text-[14px] font-medium text-[#686868]">Farmers Status</span>
          </div>
          <div className="flex flex-col items-center gap-4 xl:flex-row xl:items-center xl:justify-between">
            <div className="relative h-[220px] w-[220px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={farmersStatusData}
                    cx="50%"
                    cy="50%"
                    innerRadius={56}
                    outerRadius={84}
                    paddingAngle={2}
                    dataKey="value"
                    startAngle={90}
                    endAngle={-270}
                    stroke="none"
                  >
                    {farmersStatusData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-[12px] text-[#8d8d8d]">Total</span>
                <span className="text-[28px] font-semibold leading-none text-[#1e1e1e]">
                  {numberFormatter.format(totalFarmers)}
                </span>
              </div>
            </div>

            <div className="w-full max-w-[260px] space-y-3">
              <LegendRow
                color="#9B9B9B"
                label="Unverified"
                value={`${numberFormatter.format(unverifiedFarmers)} farmers`}
              />
              <LegendRow
                color="#9BD4B3"
                label="Verified"
                value={`${numberFormatter.format(verifiedFarmers)} farmers`}
              />
            </div>
          </div>
        </div>

        <div className="rounded-[16px] border border-[#e4e4e6] bg-white p-4">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Total_Membership_Input_Disbursed_Icon />
              <span className="text-[14px] font-medium text-[#686868]">Input Disbursement</span>
            </div>
            <span className="text-[13px] text-[#8d8d8d]">Month</span>
          </div>
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyInputData} barCategoryGap={14}>
                <XAxis dataKey="month" tick={{ fill: '#8d8d8d', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#8d8d8d', fontSize: 11 }} axisLine={false} tickLine={false} width={34} />
                <Tooltip
                  cursor={{ fill: 'rgba(5, 150, 105, 0.08)' }}
                  formatter={(value: number) => numberFormatter.format(value)}
                />
                <Bar dataKey="value" radius={[3, 3, 0, 0]} fill="#9BD4B3" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

interface LegendRowProps {
  color: string;
  label: string;
  value: string;
}

const LegendRow = ({ color, label, value }: LegendRowProps) => (
  <div className="flex items-center justify-between rounded-[10px] border border-[#efeff3] bg-[#fcfcfc] px-3 py-2">
    <span className="inline-flex items-center gap-2 text-[13px] text-[#686868]">
      <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color }} />
      {label}
    </span>
    <span className="text-[13px] font-medium text-[#686868]">{value}</span>
  </div>
);

export default OrganizationMembershipOverviewTab;
