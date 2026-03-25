import {
  BarChart3,
  Eye,
  Filter,
  MoreHorizontal,
  Package,
  Plus,
  Search,
  Tractor,
  Upload,
  UserRound,
} from 'lucide-react';
import { type ReactNode, useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';

import AddOrganizationFarmerDrawer from '@/features/Organization/FarmersManagement/AddOrganizationFarmerDrawer';
import { useAppSelector } from '@/hooks';
import { getOrganizationFarmers } from '@/services/organization';
import type { GetOrganizationFarmersResponse } from '@/services/organization/type';
import { selectBusinessCode } from '@/states/slices/businessReducer';

type FarmerRow = GetOrganizationFarmersResponse['data'][number];

const numberFormatter: Intl.NumberFormat = new Intl.NumberFormat('en-NG');

const LIST_FETCH_PAGE_SIZE = 1000;

const OrganizationFarmerManagement = () => {
  const businessCode = useAppSelector(selectBusinessCode);
  const [farmers, setFarmers] = useState<FarmerRow[]>([]);
  const [listLoading, setListLoading] = useState(false);
  const [listError, setListError] = useState<string | null>(null);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [searchText, setSearchText] = useState('');
  const [pageNumber, setPageNumber] = useState(1);
  const pageSize = 10;
  const [isAddFarmerDrawerOpen, setIsAddFarmerDrawerOpen] = useState(false);

  const fetchFarmers = useCallback(async (): Promise<void> => {
    if (!businessCode) return;
    setListLoading(true);
    setListError(null);
    try {
      const response = await getOrganizationFarmers({
        businessCode,
        pageNumber: 1,
        pageSize: LIST_FETCH_PAGE_SIZE,
      });
      if (!response.succeeded) {
        setListError(response.message || 'Unable to load farmers.');
        setFarmers([]);
        setTotalCount(0);
        return;
      }
      const rows = Array.isArray(response.data) ? response.data : [];
      setFarmers(rows);
      setTotalCount(typeof response.count === 'number' ? response.count : rows.length);
    } catch (error) {
      console.error('Failed to fetch organization farmers', error);
      setListError('Unable to load farmers.');
      setFarmers([]);
      setTotalCount(0);
    } finally {
      setListLoading(false);
    }
  }, [businessCode]);

  useEffect(() => {
    void fetchFarmers();
  }, [fetchFarmers]);

  useEffect(() => {
    setPageNumber(1);
  }, [searchText]);

  const filteredFarmers = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    if (!q) return farmers;
    return farmers.filter(
      (f) =>
        f.name.toLowerCase().includes(q) ||
        f.userId.toLowerCase().includes(q) ||
        f.phoneNumber.toLowerCase().includes(q) ||
        f.state.toLowerCase().includes(q) ||
        f.lga.toLowerCase().includes(q),
    );
  }, [farmers, searchText]);

  const totalPages = useMemo(
    () => Math.max(1, Math.ceil(filteredFarmers.length / pageSize)),
    [filteredFarmers.length, pageSize],
  );

  const paginatedFarmers = filteredFarmers.slice(
    (pageNumber - 1) * pageSize,
    pageNumber * pageSize,
  );

  const formatCount = (value: number | undefined): string => numberFormatter.format(value ?? 0);

  const handlePageChange = (nextPage: number): void => {
    if (nextPage < 1 || nextPage > totalPages) return;
    setPageNumber(nextPage);
  };

  const handleBulkUploadClick = (): void => {
    toast('Bulk upload will be available soon.');
  };

  return (
    <div className="w-full p-4 lg:p-6">
      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="mt-1 text-[14px] text-[#686868]">
            Manage all farmers that are linked to you.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            className="inline-flex items-center gap-2 rounded-[14px] border border-[#e4e4e6] bg-white px-4 py-2 text-[14px] text-[#686868] hover:bg-[#f9fafb]"
          >
            <Filter className="h-4 w-4" />
            Filter
          </button>
          <button
            type="button"
            onClick={handleBulkUploadClick}
            className="inline-flex items-center gap-2 rounded-[14px] border border-[#e4e4e6] bg-white px-4 py-2 text-[14px] text-[#686868] hover:bg-[#f9fafb]"
            title="Coming soon"
          >
            <Upload className="h-4 w-4" />
            Bulk upload
          </button>
          <button
            type="button"
            onClick={() => setIsAddFarmerDrawerOpen(true)}
            disabled={!businessCode}
            className="inline-flex items-center gap-2 rounded-[14px] border border-[#059669] bg-[#059669] px-4 py-2 text-[14px] text-white shadow-[0px_1px_2px_0px_rgba(12,156,111,0.48)] hover:bg-[#047857] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            Add farmer
          </button>
        </div>
      </div>

      <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <OverviewCard
          title="Total Farmers"
          value={listLoading ? '...' : formatCount(totalCount)}
          icon={<Tractor className="h-4 w-4 text-[#059669]" />}
          error={listError}
        />
        <OverviewCard
          title="Active Farmers"
          value={listLoading ? '...' : '—'}
          subtitle="Overview API pending"
          icon={<UserRound className="h-4 w-4 text-[#63A892]" />}
          error={listError}
        />
        <OverviewCard
          title="Farmers with Loans"
          value={listLoading ? '...' : '—'}
          subtitle="Overview API pending"
          icon={<Package className="h-4 w-4 text-[#B48B60]" />}
          error={listError}
        />
        <OverviewCard
          title="Recovery Rate"
          value={listLoading ? '...' : '—'}
          subtitle="Overview API pending"
          icon={<BarChart3 className="h-4 w-4 text-[#7583C4]" />}
          error={listError}
        />
      </div>

      <div className="rounded-[16px] border border-[#e4e4e6] bg-white">
        <div className="flex flex-col gap-4 border-b border-[#efeff3] p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-2">
            <div className="flex items-center gap-2 rounded-[12px] border border-[#e4e4e6] px-3 py-2">
              <Search className="h-4 w-4 text-[#b0b0b0]" />
              <input
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Search farmers"
                className="min-w-[160px] text-[13px] text-[#686868] outline-none"
              />
            </div>
          </div>
        </div>

        <div className="p-4">
          <div className="overflow-x-auto rounded-[12px] border border-[#efeff3]">
            <table className="min-w-full">
              <thead className="bg-[#fafafa]">
                <tr>
                  <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">S/n</th>
                  <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">Name</th>
                  <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">
                    Phone Number
                  </th>
                  <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">Agent</th>
                  <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">
                    Membership
                  </th>
                  <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">
                    Repayment %
                  </th>
                  <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">Status Level</th>
                  <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#efeff3]">
                {listLoading && (
                  <tr>
                    <td className="p-6 text-center text-[13px] text-[#686868]" colSpan={8}>
                      Loading farmers...
                    </td>
                  </tr>
                )}
                {!listLoading && listError && (
                  <tr>
                    <td className="p-6 text-center text-[13px] text-[#D14343]" colSpan={8}>
                      {listError}
                    </td>
                  </tr>
                )}
                {!listLoading && !listError && paginatedFarmers.length === 0 && (
                  <tr>
                    <td className="p-6 text-center text-[13px] text-[#686868]" colSpan={8}>
                      No farmers found.
                    </td>
                  </tr>
                )}
                {!listLoading &&
                  !listError &&
                  paginatedFarmers.map((row, index) => (
                    <tr key={row.userId} className="hover:bg-[#fafafa]">
                      <td className="px-4 py-3 text-[13px] text-[#686868]">
                        {(pageNumber - 1) * pageSize + index + 1}
                      </td>
                      <td className="px-4 py-3 text-[13px] text-[#1e1e1e]">{row.name}</td>
                      <td className="px-4 py-3 text-[13px] text-[#686868]">{row.phoneNumber}</td>
                      <td className="px-4 py-3 text-[13px] text-[#686868]">
                        {formatCount(row.agentCount)}
                      </td>
                      <td className="px-4 py-3 text-[13px] text-[#686868]">
                        {formatCount(row.membershipCount)}
                      </td>
                      <td className="px-4 py-3 text-[13px] text-[#686868]">
                        <div className="flex items-center gap-2">
                          <div className="h-1.5 w-16 overflow-hidden rounded-full bg-[#e4e4e6]">
                            <div className="h-full w-0 rounded-full bg-[#059669]" />
                          </div>
                          <span>N/A</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-[13px]">
                        <span className="inline-flex items-center gap-1 rounded-full text-[12px] font-medium text-[#686868]">
                          {row.level || 'N/A'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-[13px]">
                        <div className="flex items-center gap-2">
                          <Link
                            to={`/organization/farmers/view-farmer/${row.userId}`}
                            className="inline-flex items-center gap-2 rounded-[10px] border border-[#e8e8e8] px-3 py-2 text-[#686868] hover:bg-[#f6f6f6]"
                          >
                            <Eye className="h-4 w-4" />
                            <span className="text-[13px] text-[#686868]">View</span>
                          </Link>
                          {/* <button
                            type="button"
                            className="rounded-[10px] border border-[#e8e8e8] p-2 text-[#686868] hover:bg-[#f6f6f6]"
                            aria-label="Row actions"
                          >
                            <MoreHorizontal className="h-4 w-4" />
                          </button> */}
                        </div>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="mt-4 flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => handlePageChange(pageNumber - 1)}
                disabled={pageNumber === 1}
                className="rounded-[10px] border border-[#e4e4e6] px-3 py-2 text-[13px] text-[#686868] disabled:opacity-50"
              >
                Prev
              </button>
              <span className="text-[13px] text-[#686868]">
                Page {pageNumber} of {totalPages}
              </span>
              <button
                type="button"
                onClick={() => handlePageChange(pageNumber + 1)}
                disabled={pageNumber === totalPages}
                className="rounded-[10px] border border-[#059669] bg-[#059669] px-3 py-2 text-[13px] text-white disabled:opacity-50"
              >
                Next
              </button>
            </div>
          )}
        </div>
      </div>

      {businessCode && (
        <AddOrganizationFarmerDrawer
          isOpen={isAddFarmerDrawerOpen}
          onClose={() => setIsAddFarmerDrawerOpen(false)}
          onSuccess={() => void fetchFarmers()}
          businessCode={businessCode}
        />
      )}
    </div>
  );
};

interface OverviewCardProps {
  title: string;
  value: string;
  icon: ReactNode;
  error: string | null;
  subtitle?: string;
}

const OverviewCard = ({ title, value, icon, error, subtitle }: OverviewCardProps) => {
  return (
    <div className="rounded-[14px] border border-[#e4e4e6] bg-white p-4">
      <div className="mb-3 inline-flex rounded-full bg-[#f5f5f5] p-2">{icon}</div>
      <p className="text-[13px] text-[#7a7a7a]">{title}</p>
      <p className="mt-1 text-[28px] font-semibold leading-none text-[#1e1e1e]">
        {error ? '--' : value}
      </p>
      {subtitle && !error && (
        <p className="mt-1 text-[11px] text-[#a0a0a0]">{subtitle}</p>
      )}
    </div>
  );
};

export default OrganizationFarmerManagement;
