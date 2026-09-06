import AppTable, { AppTableColumn } from '@/components/ui/AppTable';
import type { GetOrganizationMembershipsResponse } from '@/services/organization/type';

// Extracting row type safely from response array
type FinancingPackageItem = {
  id: number;
  packageName: string;
  type: string;
  subType?: string;
  membersCount: number;
  financedValue: number;
  outstandingAmount: number;
  status: string;
}

interface OrganizationMembershipFinancingBreakdownTabProps {
  packages: FinancingPackageItem[];
}


const currencyFormatter = new Intl.NumberFormat('en-NG', {
  style: 'currency',
  currency: 'NGN',
  maximumFractionDigits: 0,
});

const columns: AppTableColumn<FinancingPackageItem>[] = [
  {
    key: 'packageName',
    header: 'Package',
    accessor: 'packageName',
  },
  {
    key: 'type',
    header: 'Type',
    render: (row) => (
      <span>
        {row.type}
        {row.subType ? ` . ${row.subType}` : ''}
      </span>
    ),
  },
  {
    key: 'members',
    header: 'Members',
    accessor: 'membersCount',
  },
  {
    key: 'financedValue',
    header: 'Financed Value',
    render: (row) => currencyFormatter.format(row.financedValue),
  },
  {
    key: 'outstanding',
    header: 'Outstanding',
    render: (row) => currencyFormatter.format(row.outstandingAmount),
  },
  {
    key: 'status',
    header: 'Status',
    render: (row) => {
      const isActive = row.status?.toLowerCase() === 'active';
      return (
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[12px] font-medium capitalize ${
            isActive
              ? 'border-[#e4e4e6] bg-white text-[#1e1e1e]'
              : 'border-gray-200 bg-gray-50 text-gray-500'
          }`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              isActive ? 'bg-[#059669]' : 'bg-gray-400'
            }`}
          />
          {row.status}
        </span>
      );
    },
  },
];

const OrganizationMembershipFinancingBreakdownTab = ({
  packages,
}: OrganizationMembershipFinancingBreakdownTabProps) => {
  return (
    <div className="p-4">
      <AppTable<FinancingPackageItem>
        columns={columns}
        data={packages ?? []}
        rowKey={(row, idx) => row.id ?? idx}
        showSerialNumber
        serialNumberHeader="S/n"
        emptyMessage="Pending Implementation."
        // emptyMessage="No financing packages found."
      />
    </div>
  );
};

export default OrganizationMembershipFinancingBreakdownTab;