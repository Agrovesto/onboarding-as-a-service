import { Menu, Transition } from '@headlessui/react';
import {
  Check,
  ChevronRight,
  Ellipsis,
  Eye,
  Filter,
  MapPin,
  Pencil,
  Plus,
  Search,
  SquarePen,
  Upload,
  Users,
  Wallet,
  Zap,
} from 'lucide-react';
import { Fragment, useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import OrganizationAddMembershipModal from './OrganizationAddMembershipModal';

import { Total_Membership_Farmers_Icon, Total_Membership_Input_Disbursed_Icon, Total_Membership_Recovery_Amount_Icon, Total_Membership_UnVerified_Farmers_Icon, Total_Membership_Verified_Farmers_Icon, Total_Memberships_Icon } from '@/components/iconSvgs';
import BulkUploadModal from '@/components/membership/BulkUploadModal';
import { useAppSelector } from '@/hooks';
import { getOrganizationMembershipOverview, getOrganizationMemberships } from '@/services/organization';
import type {
  GetOrganizationMembershipOverviewResponse,
  GetOrganizationMembershipsResponse,
} from '@/services/organization/type';
import { selectBusinessCode } from '@/states/slices/businessReducer';

type OrganizationMembershipRow = GetOrganizationMembershipsResponse['data'][number];
type MembershipStatusFilter = 'all' | 'active' | 'inactive';
type MembershipLocationFilter = string;

const numberFormatter: Intl.NumberFormat = new Intl.NumberFormat('en-NG');
const nairaFormatter: Intl.NumberFormat = new Intl.NumberFormat('en-NG', {
  style: 'currency',
  currency: 'NGN',
  maximumFractionDigits: 0,
});

const OrganizationMembershipManagement = () => {
  const navigate = useNavigate();
  const businessCode = useAppSelector(selectBusinessCode);
  const [overview, setOverview] = useState<GetOrganizationMembershipOverviewResponse['data'] | null>(null);
  const [overviewLoading, setOverviewLoading] = useState<boolean>(false);
  const [overviewError, setOverviewError] = useState<string | null>(null);

  const [memberships, setMemberships] = useState<OrganizationMembershipRow[]>([]);
  const [listLoading, setListLoading] = useState<boolean>(false);
  const [listError, setListError] = useState<string | null>(null);
  const [totalCount, setTotalCount] = useState<number>(0);

  const [searchText, setSearchText] = useState('');
  const [statusFilter, setStatusFilter] = useState<MembershipStatusFilter>('all');
  const [locationFilter, setLocationFilter] = useState<MembershipLocationFilter>('all');
  const [isStatusSubmenuOpen, setIsStatusSubmenuOpen] = useState<boolean>(false);
  const [isLocationSubmenuOpen, setIsLocationSubmenuOpen] = useState<boolean>(false);

  const [pageNumber, setPageNumber] = useState<number>(1);
  const pageSize = 10;

  const [isAddMembershipOpen, setIsAddMembershipOpen] = useState<boolean>(false);
  const [isBulkUploadOpen, setIsBulkUploadOpen] = useState<boolean>(false);

  const fetchOverview = useCallback(async (): Promise<void> => {
    if (!businessCode) return;
    setOverviewLoading(true);
    setOverviewError(null);
    try {
      const response = await getOrganizationMembershipOverview({ businessCode });
      if (!response.succeeded) {
        setOverviewError(response.message || 'Unable to load membership overview.');
        setOverview(null);
        return;
      }
      setOverview(response.data);
    } catch (error) {
      console.error('Failed to fetch organization membership overview', error);
      setOverviewError('Unable to load membership overview.');
      setOverview(null);
    } finally {
      setOverviewLoading(false);
    }
  }, [businessCode]);

  const fetchMemberships = useCallback(async (): Promise<void> => {
    if (!businessCode) return;
    setListLoading(true);
    setListError(null);
    try {
      const response = await getOrganizationMemberships({
        businessCode,
        pageNumber: 1,
        pageSize: 1000,
      });
      if (!response.succeeded) {
        setListError(response.message || 'Unable to load memberships.');
        setMemberships([]);
        setTotalCount(0);
        return;
      }
      const rows = Array.isArray(response.data) ? response.data : [];
      setMemberships(rows);
      setTotalCount(typeof response.count === 'number' ? response.count : rows.length);
    } catch (error) {
      console.error('Failed to fetch organization memberships', error);
      setListError('Unable to load memberships.');
      setMemberships([]);
      setTotalCount(0);
    } finally {
      setListLoading(false);
    }
  }, [businessCode]);

  useEffect(() => {
    void fetchOverview();
    void fetchMemberships();
  }, [fetchOverview, fetchMemberships]);

  useEffect(() => {
    setPageNumber(1);
  }, [searchText, statusFilter, locationFilter]);

  const locationOptions = useMemo((): string[] => {
    return Array.from(new Set(memberships.map((row) => row.location).filter(Boolean))).sort((a, b) =>
      a.localeCompare(b),
    );
  }, [memberships]);

  const filteredMemberships = useMemo(() => {
    const q = searchText.trim().toLowerCase();

    return memberships.filter((membership) => {
      const statusValue = membership.hasbeenAssignedAgent ? 'active' : 'inactive';
      const matchesStatus = statusFilter === 'all' ? true : statusValue === statusFilter;
      const matchesLocation = locationFilter === 'all' ? true : membership.location === locationFilter;

      const matchesSearch =
        q.length === 0
          ? true
          : membership.name.toLowerCase().includes(q) ||
          membership.userId.toLowerCase().includes(q) ||
          membership.phoneNumber.toLowerCase().includes(q) ||
          membership.location.toLowerCase().includes(q) ||
          membership.state.toLowerCase().includes(q) ||
          membership.lga.toLowerCase().includes(q);

      return matchesStatus && matchesLocation && matchesSearch;
    });
  }, [memberships, searchText, statusFilter, locationFilter]);

  const totalPages = useMemo(
    () => Math.max(1, Math.ceil(filteredMemberships.length / pageSize)),
    [filteredMemberships.length],
  );
  const paginatedMemberships = filteredMemberships.slice(
    (pageNumber - 1) * pageSize,
    pageNumber * pageSize,
  );

  const handlePageChange = (nextPage: number): void => {
    if (nextPage < 1 || nextPage > totalPages) return;
    setPageNumber(nextPage);
  };

  return (
    <div className="w-full p-4 lg:p-6">
      <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        <OverviewCard
          title="Total Memberships"
          value={overviewLoading ? '...' : numberFormatter.format(overview?.totalMemberships ?? totalCount)}
          icon={<Total_Memberships_Icon />}
          error={overviewError}
        />
        <OverviewCard
          title="Total Farmers"
          value={overviewLoading ? '...' : numberFormatter.format(overview?.totalFarmers ?? 0)}
          icon={<Total_Membership_Farmers_Icon />}
          error={overviewError}
        />
        <OverviewCard
          title="Verified Farmers"
          value={overviewLoading ? '...' : numberFormatter.format(overview?.totalVerifiedFarmers ?? 0)}
          icon={<Total_Membership_Verified_Farmers_Icon />}
          error={overviewError}
        />
        <OverviewCard
          title="Unverified Farmers"
          value={overviewLoading ? '...' : numberFormatter.format(overview?.totalUnverifiedFarmers ?? 0)}
          icon={<Total_Membership_UnVerified_Farmers_Icon />}
          error={overviewError}
        />
        <OverviewCard
          title="Total Recovery Amount"
          value={overviewLoading ? '...' : nairaFormatter.format(overview?.totalRecoveryAmount ?? 0)}
          icon={<Total_Membership_Recovery_Amount_Icon />}
          error={overviewError}
        />
        <OverviewCard
          title="Total Input Disbursed"
          value={overviewLoading ? '...' : numberFormatter.format(overview?.totalInputDisbursed ?? 0)}
          icon={<Total_Membership_Input_Disbursed_Icon />}
          error={overviewError}
        />
      </div>

      <div className="bg-white">
        <div className="flex flex-col gap-4 p-4 lg:flex-row lg:items-center lg:justify-between">
          <p className="text-[16px] font-medium text-[#686868]">Manage all memberships that are linked to you</p>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 rounded-[12px] border border-[#e4e4e6] px-3 py-2">
              <Search className="h-4 w-4 text-[#b0b0b0]" />
              <input
                value={searchText}
                onChange={(event) => setSearchText(event.target.value)}
                placeholder="Search"
                className="min-w-[160px] text-[13px] text-[#686868] outline-none"
              />
            </div>

            <Menu as="div" className="relative inline-block text-left">
              <Menu.Button
                onClick={() => {
                  setIsStatusSubmenuOpen(false);
                  setIsLocationSubmenuOpen(false);
                }}
                className="inline-flex items-center gap-2 rounded-[14px] border border-[#e4e4e6] bg-white px-4 py-2 text-[14px] text-[#686868] hover:bg-[#f9fafb]"
              >
                <Filter className="h-4 w-4" />
                Filter
              </Menu.Button>
              <Transition
                as={Fragment}
                enter="transition ease-out duration-100"
                enterFrom="transform opacity-0 scale-95"
                enterTo="transform opacity-100 scale-100"
                leave="transition ease-in duration-75"
                leaveFrom="transform opacity-100 scale-100"
                leaveTo="transform opacity-0 scale-95"
              >
                <Menu.Items
                  onMouseLeave={() => {
                    setIsStatusSubmenuOpen(false);
                    setIsLocationSubmenuOpen(false);
                  }}
                  className="absolute right-0 z-20 mt-2 w-[190px] origin-top-right rounded-[12px] border border-[#e8e8e8] bg-white p-2 shadow-lg focus:outline-none"
                >
                  <div className="text-[11px] text-[#9a9a9a]">Filter</div>

                  <div className="relative mt-1">
                    <button
                      type="button"
                      onMouseEnter={() => setIsLocationSubmenuOpen(true)}
                      onFocus={() => setIsLocationSubmenuOpen(true)}
                      onClick={() => setIsLocationSubmenuOpen((prev) => !prev)}
                      className={`flex w-full items-center justify-between rounded-[8px] px-2 py-2 text-left text-[13px] ${isLocationSubmenuOpen ? 'bg-[#f6f6f6]' : ''
                        }`}
                    >
                      <span className="inline-flex items-center gap-2 text-[#686868]">
                        <MapPin className="h-4 w-4" />
                        Location
                      </span>
                      <ChevronRight className="h-4 w-4 text-[#8d8d8d]" />
                    </button>

                    {isLocationSubmenuOpen && (
                      <div className="absolute left-full top-0 z-30 ml-1 max-h-56 w-[170px] overflow-auto rounded-[12px] border border-[#e8e8e8] bg-white p-1 shadow-lg">
                        <button
                          type="button"
                          onClick={() => setLocationFilter('all')}
                          className="flex w-full items-center justify-between rounded-[8px] px-2 py-2 text-left text-[13px] text-[#686868] hover:bg-[#f6f6f6]"
                        >
                          All
                          {locationFilter === 'all' && <Check className="h-4 w-4 text-[#059669]" />}
                        </button>
                        {locationOptions.map((location) => (
                          <button
                            key={location}
                            type="button"
                            onClick={() => setLocationFilter(location)}
                            className="flex w-full items-center justify-between rounded-[8px] px-2 py-2 text-left text-[13px] text-[#686868] hover:bg-[#f6f6f6]"
                          >
                            {location}
                            {locationFilter === location && <Check className="h-4 w-4 text-[#059669]" />}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="relative mt-1">
                    <button
                      type="button"
                      onMouseEnter={() => setIsStatusSubmenuOpen(true)}
                      onFocus={() => setIsStatusSubmenuOpen(true)}
                      onClick={() => setIsStatusSubmenuOpen((prev) => !prev)}
                      className={`flex w-full items-center justify-between rounded-[8px] px-2 py-2 text-left text-[13px] ${isStatusSubmenuOpen ? 'bg-[#f6f6f6]' : ''
                        }`}
                    >
                      <span className="inline-flex items-center gap-2 text-[#686868]">
                        <Zap className="h-4 w-4" />
                        Status
                      </span>
                      <ChevronRight className="h-4 w-4 text-[#8d8d8d]" />
                    </button>

                    {isStatusSubmenuOpen && (
                      <div className="absolute left-full top-0 z-30 ml-1 w-[130px] rounded-[12px] border border-[#e8e8e8] bg-white p-1 shadow-lg">
                        <button
                          type="button"
                          onClick={() => setStatusFilter('active')}
                          className="flex w-full items-center justify-between rounded-[8px] px-2 py-2 text-left text-[13px] text-[#686868] hover:bg-[#f6f6f6]"
                        >
                          Active
                          {statusFilter === 'active' && <Check className="h-4 w-4 text-[#059669]" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => setStatusFilter('inactive')}
                          className="flex w-full items-center justify-between rounded-[8px] px-2 py-2 text-left text-[13px] text-[#686868] hover:bg-[#f6f6f6]"
                        >
                          Inactive
                          {statusFilter === 'inactive' && <Check className="h-4 w-4 text-[#059669]" />}
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="my-1 border-t border-[#efeff3]" />
                  <button
                    type="button"
                    onClick={() => {
                      setStatusFilter('all');
                      setLocationFilter('all');
                      setIsLocationSubmenuOpen(false);
                      setIsStatusSubmenuOpen(false);
                    }}
                    className="w-full rounded-[8px] px-2 py-2 text-left text-[13px] text-[#686868] hover:bg-[#f6f6f6]"
                  >
                    Clear filters
                  </button>
                </Menu.Items>
              </Transition>
            </Menu>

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
              onClick={() => setIsAddMembershipOpen(true)}
              className="inline-flex items-center gap-2 rounded-[14px] border border-[#059669] bg-[#059669] px-4 py-2 text-[14px] text-white shadow-[0px_1px_2px_0px_rgba(12,156,111,0.48)] hover:bg-[#047857]"
            >
              <Plus className="h-4 w-4" />
              Add Membership
            </button>
          </div>
        </div>

        <div className="p-4">
          <div className="overflow-x-auto rounded-[12px] border border-[#efeff3]">
            <table className="min-w-full">
              <thead className="bg-[#fafafa]">
                <tr>
                  <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">S/n</th>
                  <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">Membership Name</th>
                  <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">Location</th>
                  <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">Total Farmer</th>
                  <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">Verified Farmers</th>
                  <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">Wallet Balance</th>
                  <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">Total Input Received</th>
                  <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">Recovery Amount</th>
                  <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">Status</th>
                  <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#efeff3]">
                {listLoading && (
                  <tr>
                    <td className="p-6 text-center text-[13px] text-[#686868]" colSpan={10}>
                      Loading memberships...
                    </td>
                  </tr>
                )}
                {!listLoading && listError && (
                  <tr>
                    <td className="p-6 text-center text-[13px] text-[#D14343]" colSpan={10}>
                      {listError}
                    </td>
                  </tr>
                )}
                {!listLoading && !listError && paginatedMemberships.length === 0 && (
                  <tr>
                    <td className="p-6 text-center text-[13px] text-[#686868]" colSpan={10}>
                      No memberships found.
                    </td>
                  </tr>
                )}
                {!listLoading &&
                  !listError &&
                  paginatedMemberships.map((row, index) => (
                    <tr key={row.userId} className="hover:bg-[#fafafa]">
                      <td className="px-4 py-3 text-[13px] text-[#686868]">{(pageNumber - 1) * pageSize + index + 1}</td>
                      <td className="px-4 py-3 text-[13px] text-[#1e1e1e]">{row.name}</td>
                      <td className="px-4 py-3 text-[13px] text-[#686868]">{row.location}</td>
                      <td className="px-4 py-3 text-[13px] text-[#686868]">{numberFormatter.format(row.totalFarmers)}</td>
                      <td className="px-4 py-3 text-[13px] text-[#686868]">{numberFormatter.format(row.totalVerifiedFarmers)}</td>
                      <td className="px-4 py-3 text-[13px] text-[#686868]">{nairaFormatter.format(row.walletBalance)}</td>
                      <td className="px-4 py-3 text-[13px] text-[#686868]">{numberFormatter.format(row.totalInputReceived)}</td>
                      <td className="px-4 py-3 text-[13px] text-[#686868]">{nairaFormatter.format(row.recoveryAmount)}</td>
                      <td className="px-4 py-3 text-[13px]">
                        <span className="inline-flex items-center gap-1 rounded-full border border-[#efeff3] bg-[#ffffff] px-[12px] py-[2px] text-[12px] font-medium text-[#686868]">
                          <span className={`h-1.5 w-1.5 rounded-full ${row.hasbeenAssignedAgent ? 'bg-[#16A34A]' : 'bg-[#9ca3af]'}`} />
                          {row.hasbeenAssignedAgent ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-[13px]">
                        <Menu as="div" className="relative inline-block text-left">
                          <Menu.Button className="inline-flex items-center justify-center rounded-[10px] border border-[#e8e8e8] p-2 text-[#686868] hover:bg-[#f6f6f6]">
                            <Ellipsis className="h-4 w-4" />
                          </Menu.Button>
                          <Transition
                            as={Fragment}
                            enter="transition ease-out duration-100"
                            enterFrom="transform opacity-0 scale-95"
                            enterTo="transform opacity-100 scale-100"
                            leave="transition ease-in duration-75"
                            leaveFrom="transform opacity-100 scale-100"
                            leaveTo="transform opacity-0 scale-95"
                          >
                            <Menu.Items className="absolute right-0 z-20 mt-2 w-40 origin-top-right rounded-[12px] border border-[#e8e8e8] bg-white p-1 shadow-lg focus:outline-none">
                              <Menu.Item>
                                {({ active }) => (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      void navigate(`/organization/membership/${row.userId}?Id=${row.id}`);
                                    }}
                                    className={`flex w-full items-center gap-2 rounded-[10px] px-3 py-2 text-left text-[13px] ${active ? 'bg-[#f6f6f6] text-[#1e1e1e]' : 'text-[#686868]'}`}
                                  >
                                    <Eye className="h-4 w-4" />
                                    View
                                  </button>
                                )}
                              </Menu.Item>
                              <Menu.Item>
                                {({ active }) => (
                                  <button
                                    type="button"
                                    className={`flex w-full items-center gap-2 rounded-[10px] px-3 py-2 text-left text-[13px] ${active ? 'bg-[#f6f6f6] text-[#1e1e1e]' : 'text-[#686868]'}`}
                                  >
                                    <SquarePen className="h-4 w-4" />
                                    Edit
                                  </button>
                                )}
                              </Menu.Item>
                            </Menu.Items>
                          </Transition>
                        </Menu>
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
              <span className="text-[13px] text-[#686868]">Page {pageNumber} of {totalPages}</span>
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
        <OrganizationAddMembershipModal
          isOpen={isAddMembershipOpen}
          onClose={() => setIsAddMembershipOpen(false)}
          onSuccess={() => {
            void fetchOverview();
            void fetchMemberships();
          }}
        />
      )}

      {businessCode && (
        <BulkUploadModal
          isOpen={isBulkUploadOpen}
          onClose={() => setIsBulkUploadOpen(false)}
          onSuccess={() => {
            void fetchMemberships();
            void fetchOverview();
          }}
          businessCode={businessCode}
        />
      )}
    </div>
  );
};

interface OverviewCardProps {
  title: string;
  value: string;
  icon: React.ReactNode;
  error: string | null;
}

const OverviewCard = ({ title, value, icon, error }: OverviewCardProps) => (
  <div className="rounded-[14px] border border-[#e4e4e6] bg-white p-4">
    <div className="mb-3">{icon}</div>
    <p className="text-[13px] text-[#7a7a7a]">{title}</p>
    <p className="mt-1 text-[20px] font-semibold leading-none text-[#1e1e1e]">{error ? '--' : value}</p>
  </div>
);

export default OrganizationMembershipManagement;

