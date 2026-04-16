import {
  Dialog,
  Menu,
  Transition,
} from '@headlessui/react';
import {
  Ban,
  CalendarDays,
  Check,
  ChevronRight,
  Ellipsis,
  Eye,
  Filter,
  Plus,
  Search,
  Upload,
  Zap,
  X,
} from 'lucide-react';
import { Fragment, type ReactNode, useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';

import { Active_Farmers_Icon, Deactivate_Farmer_Icon, Farmers_with_Loans_Icon, Recovery_Rate_Icon, Total_Farmers_Icon } from '@/components/iconSvgs';
import BulkUploadModal from '@/components/membership/BulkUploadModal';
import AddOrganizationFarmerDrawer from '@/features/Organization/FarmersManagement/AddOrganizationFarmerDrawer';
import { useAppSelector } from '@/hooks';
import {
  OrganizationDeactivateFarmer,
  getOrganizationFarmerOverview,
  getOrganizationFarmers,
} from '@/services/organization';
import type {
  GetOrganizationFarmersResponse,
  OrganizationFarmerManagementOverviewData,
} from '@/services/organization/type';
import { selectBusinessCode } from '@/states/slices/businessReducer';

type FarmerRow = GetOrganizationFarmersResponse['data'][number];

const numberFormatter: Intl.NumberFormat = new Intl.NumberFormat('en-NG');

const LIST_FETCH_PAGE_SIZE = 1000;

const OrganizationFarmerManagement = () => {
  const businessCode = useAppSelector(selectBusinessCode);
  const [overview, setOverview] = useState<OrganizationFarmerManagementOverviewData | null>(null);
  const [overviewLoading, setOverviewLoading] = useState(false);
  const [overviewError, setOverviewError] = useState<string | null>(null);
  const [farmers, setFarmers] = useState<FarmerRow[]>([]);
  const [listLoading, setListLoading] = useState(false);
  const [listError, setListError] = useState<string | null>(null);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [searchText, setSearchText] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [dateFilter, setDateFilter] = useState<'none' | 'newest' | 'oldest'>('none');
  const [isStatusSubmenuOpen, setIsStatusSubmenuOpen] = useState(false);
  const [pageNumber, setPageNumber] = useState(1);
  const pageSize = 10;
  const [isAddFarmerDrawerOpen, setIsAddFarmerDrawerOpen] = useState(false);
  const [isBulkUploadOpen, setIsBulkUploadOpen] = useState(false);
  const [deactivateTarget, setDeactivateTarget] = useState<FarmerRow | null>(null);
  const [deactivateReason, setDeactivateReason] = useState('');
  const [isDeactivating, setIsDeactivating] = useState(false);

  const fetchOverview = useCallback(async (): Promise<void> => {
    if (!businessCode) return;
    setOverviewLoading(true);
    setOverviewError(null);
    try {
      const response = await getOrganizationFarmerOverview({ businessCode });
      if (!response.succeeded) {
        setOverviewError(response.message || 'Unable to load overview.');
        setOverview(null);
        return;
      }
      setOverview(response.data);
    } catch (error) {
      console.error('Failed to fetch organization farmer overview', error);
      setOverviewError('Unable to load overview.');
      setOverview(null);
    } finally {
      setOverviewLoading(false);
    }
  }, [businessCode]);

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
    void fetchOverview();
    void fetchFarmers();
  }, [fetchOverview, fetchFarmers]);

  useEffect(() => {
    setPageNumber(1);
  }, [searchText, statusFilter, dateFilter]);

  const filteredFarmers = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    const filtered = farmers.filter((farmer) => {
      const levelText = String(farmer.level).toLowerCase();
      const statusValue = levelText === 'inactive' ? 'inactive' : 'active';
      const matchesStatus = statusFilter === 'all' ? true : statusValue === statusFilter;

      const matchesSearch =
        q.length === 0
          ? true
          : String(farmer.name).toLowerCase().includes(q) ||
            String(farmer.userId).toLowerCase().includes(q) ||
            String(farmer.phoneNumber).toLowerCase().includes(q) ||
            String(farmer.state).toLowerCase().includes(q) ||
            String(farmer.lga).toLowerCase().includes(q) ||
            levelText.includes(q);

      return matchesStatus && matchesSearch;
    });

    if (dateFilter === 'none') return filtered;
    return [...filtered].sort((first, second) => {
      const firstDate = new Date(first.createdOn).getTime();
      const secondDate = new Date(second.createdOn).getTime();
      if (Number.isNaN(firstDate) || Number.isNaN(secondDate)) return 0;
      return dateFilter === 'newest' ? secondDate - firstDate : firstDate - secondDate;
    });
  }, [farmers, searchText, statusFilter, dateFilter]);

  const totalPages = useMemo(
    () => Math.max(1, Math.ceil(filteredFarmers.length / pageSize)),
    [filteredFarmers.length, pageSize],
  );

  const paginatedFarmers = filteredFarmers.slice(
    (pageNumber - 1) * pageSize,
    pageNumber * pageSize,
  );

  const formatCount = (value: number | undefined): string => numberFormatter.format(value ?? 0);

  const formatRecoveryRate = (value: number | undefined): string => {
    const n = value ?? 0;
    const text = Number.isInteger(n) ? numberFormatter.format(n) : n.toLocaleString('en-NG', { maximumFractionDigits: 1 });
    return `${text}%`;
  };

  const handlePageChange = (nextPage: number): void => {
    if (nextPage < 1 || nextPage > totalPages) return;
    setPageNumber(nextPage);
  };

  const handleBulkUploadClick = (): void => {
    setIsBulkUploadOpen(true);
  };

  const closeDeactivateModal = (): void => {
    if (isDeactivating) return;
    setDeactivateTarget(null);
    setDeactivateReason('');
  };

  const handleDeactivateFarmer = async (): Promise<void> => {
    if (!deactivateTarget) return;
    if (!deactivateReason.trim()) {
      toast.error('Reason is required.');
      return;
    }
    setIsDeactivating(true);
    try {
      const response = await OrganizationDeactivateFarmer({
        farmerUserId: deactivateTarget.userId,
        reason: deactivateReason.trim(),
      });
      if (!response.succeeded) {
        toast.error(response.message || 'Unable to deactivate farmer.');
        return;
      }
      toast.success(response.message || 'Farmer deactivated successfully.');
      closeDeactivateModal();
      await Promise.all([fetchFarmers(), fetchOverview()]);
    } catch (error) {
      console.error('OrganizationDeactivateFarmer failed', error);
      toast.error('Unable to deactivate farmer.');
    } finally {
      setIsDeactivating(false);
    }
  };

  return (
    <div className="w-full p-4 lg:p-6">
      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="mt-1 text-[14px] text-[#686868]">
            Manage all farmers that are linked to you.
          </p>
        </div>

      </div>

      <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <OverviewCard
          title="Total Farmers"
          value={
            overviewLoading
              ? '...'
              : formatCount(overview?.totalFarmers ?? totalCount)
          }
          icon={<Total_Farmers_Icon />}
          error={overviewError}
        />
        <OverviewCard
          title="Active Farmers"
          value={overviewLoading ? '...' : formatCount(overview?.activeFarmers)}
          icon={<Active_Farmers_Icon />}
          error={overviewError}
        />
        <OverviewCard
          title="Farmers with Loans"
          value={overviewLoading ? '...' : formatCount(overview?.farmersWithLoans)}
          icon={<Farmers_with_Loans_Icon />}
          error={overviewError}
        />
        <OverviewCard
          title="Recovery Rate"
          value={overviewLoading ? '...' : formatRecoveryRate(overview?.recoveryRate)}
          icon={<Recovery_Rate_Icon />}
          error={overviewError}
        />
      </div>

      <div className=" bg-white">
        <div className="flex flex-col gap-4 p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-2">
            <p className="text-[16px] font-medium text-[#686868]">Manage all farmers that are linked to you</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 rounded-[12px] border border-[#e4e4e6] px-3 py-2">
              <Search className="h-4 w-4 text-[#b0b0b0]" />
              <input
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Search farmers"
                className="min-w-[160px] text-[13px] text-[#686868] outline-none"
              />
            </div>
            <Menu as="div" className="relative inline-block text-left">
              <Menu.Button
                type="button"
                onClick={() => setIsStatusSubmenuOpen(false)}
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
                  onMouseLeave={() => setIsStatusSubmenuOpen(false)}
                  className="absolute right-0 z-20 mt-2 w-[230px] origin-top-right rounded-[12px] border border-[#e8e8e8] bg-white p-2 shadow-lg focus:outline-none"
                >
                  <Menu.Item>
                    {({ active }) => (
                      <button
                        type="button"
                        onClick={() => {
                          setDateFilter((prev) => (prev === 'newest' ? 'oldest' : 'newest'));
                        }}
                        className={`flex w-full items-center justify-between rounded-[8px] px-2 py-2 text-left text-[13px] ${
                          active ? 'bg-[#f6f6f6]' : ''
                        }`}
                      >
                        <span className="inline-flex items-center gap-2 text-[#686868]">
                          <CalendarDays className="h-4 w-4" />
                          Date
                        </span>
                        <span className="text-[11px] text-[#9a9a9a]">
                          {dateFilter === 'oldest' ? 'Oldest' : 'Newest'}
                        </span>
                      </button>
                    )}
                  </Menu.Item>
                  <div className="my-1 border-t border-[#efeff3]" />
                  <div className="relative">
                    <button
                      type="button"
                      onMouseEnter={() => setIsStatusSubmenuOpen(true)}
                      onFocus={() => setIsStatusSubmenuOpen(true)}
                      onClick={() => setIsStatusSubmenuOpen((prev) => !prev)}
                      className={`flex w-full items-center justify-between rounded-[8px] px-2 py-2 text-left text-[13px] ${
                        isStatusSubmenuOpen ? 'bg-[#f6f6f6]' : ''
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
                  <Menu.Item>
                    {({ active }) => (
                      <button
                        type="button"
                        onClick={() => {
                          setDateFilter('none');
                          setStatusFilter('all');
                          setIsStatusSubmenuOpen(false);
                        }}
                        className={`w-full rounded-[8px] px-2 py-2 text-left text-[13px] ${
                          active ? 'bg-[#f6f6f6]' : ''
                        } text-[#686868]`}
                      >
                        Clear filters
                      </button>
                    )}
                  </Menu.Item>
                </Menu.Items>
              </Transition>
            </Menu>
            <button
              type="button"
              onClick={handleBulkUploadClick}
              className="inline-flex items-center gap-2 rounded-[14px] border border-[#e4e4e6] bg-white px-4 py-2 text-[14px] text-[#686868] hover:bg-[#f9fafb]"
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
                  <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">Status</th>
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
                        <span className="inline-flex items-center gap-1 rounded-full border border-[#efeff3] bg-[#ffffff] px-[12px] py-[2px] text-[12px] font-medium text-[#686868]">
                          <span className="h-1.5 w-1.5 rounded-full bg-[#16A34A]" />
                          {(String(row.level).toLowerCase() === 'inactive' ? 'Inactive' : 'Active')}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-[13px]">
                        <Menu as="div" className="relative inline-block text-left">
                          <Menu.Button
                            type="button"
                            className="inline-flex items-center justify-center rounded-[10px] border border-[#e8e8e8] p-2 text-[#686868] hover:bg-[#f6f6f6]"
                          >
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
                            <Menu.Items className="absolute right-0 z-20 mt-2 w-44 origin-top-right rounded-[12px] border border-[#e8e8e8] bg-white p-1 shadow-lg focus:outline-none">
                              <Menu.Item>
                                {({ active }) => (
                                  <Link
                                    to={`/organization/farmers/view-farmer/${row.userId}`}
                                    className={`flex items-center gap-2 rounded-[10px] px-3 py-2 text-[13px] ${active ? 'bg-[#f6f6f6] text-[#1e1e1e]' : 'text-[#686868]'}`}
                                  >
                                    <Eye className="h-4 w-4" />
                                    View details
                                  </Link>
                                )}
                              </Menu.Item>
                              <Menu.Item>
                                {({ active }) => (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setDeactivateTarget(row);
                                      setDeactivateReason('');
                                    }}
                                    className={`flex w-full items-center gap-2 rounded-[10px] px-3 py-2 text-left text-[13px] ${active ? 'bg-[#fff1f2]' : ''} text-[#ef4444]`}
                                  >
                                    <Ban className="h-4 w-4" />
                                    Deactivate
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
        <BulkUploadModal
          isOpen={isBulkUploadOpen}
          onClose={() => setIsBulkUploadOpen(false)}
          onSuccess={() => {
            void fetchFarmers();
            void fetchOverview();
          }}
          businessCode={businessCode}
          useOrganizationEndpoint
        />
      )}

      {businessCode && (
        <AddOrganizationFarmerDrawer
          isOpen={isAddFarmerDrawerOpen}
          onClose={() => setIsAddFarmerDrawerOpen(false)}
          onSuccess={() => {
            void fetchFarmers();
            void fetchOverview();
          }}
          businessCode={businessCode}
        />
      )}

      {/* Deactivate Farmer Modal */}
      <Transition appear show={deactivateTarget != null} as={Fragment}>
        <Dialog as="div" className="relative z-50" onClose={closeDeactivateModal}>
          <Transition.Child
            as={Fragment}
            enter="ease-out duration-300"
            enterFrom="opacity-0"
            enterTo="opacity-100"
            leave="ease-in duration-200"
            leaveFrom="opacity-100"
            leaveTo="opacity-0"
          >
            <div className="fixed inset-0 bg-black/40" />
          </Transition.Child>
          <div className="fixed inset-0 overflow-y-auto">
            <div className="flex min-h-full items-center justify-center p-4">
              <Transition.Child
                as={Fragment}
                enter="ease-out duration-300"
                enterFrom="opacity-0 scale-95"
                enterTo="opacity-100 scale-100"
                leave="ease-in duration-200"
                leaveFrom="opacity-100 scale-100"
                leaveTo="opacity-0 scale-95"
              >
                <Dialog.Panel className="w-full max-w-[539px] overflow-hidden rounded-[16px] bg-white shadow-xl">
                  <div className="relative px-6 py-12 text-center">
                    <button
                      type="button"
                      onClick={closeDeactivateModal}
                      disabled={isDeactivating}
                      className="absolute right-6 top-6 text-[#7a7a7a] hover:text-[#1e1e1e] disabled:opacity-50"
                    >
                      <X className="h-8 w-8" />
                    </button>
                    <div className="mx-auto mb-4 flex items-center justify-center">
                      <Deactivate_Farmer_Icon />
                    </div>
                    <Dialog.Title className="text-[16px] font-medium leading-[1.2] text-[#1e1e1e]">
                      Deactivate Farmer
                    </Dialog.Title>
                  </div>

                  <div className="border-t border-[#efeff3] px-8 py-10">
                    <label htmlFor="deactivate-reason" className="mb-3 block text-[14px] leading-none text-[#686868]">
                      Reason
                    </label>
                    <textarea
                      id="deactivate-reason"
                      value={deactivateReason}
                      onChange={(event) => setDeactivateReason(event.target.value)}
                      placeholder="Enter reason"
                      rows={4}
                      disabled={isDeactivating}
                      className="w-full resize-none rounded-[12px] border border-[#E8E8E8] px-6 py-5 text-[14px] text-[#1e1e1e] outline-none placeholder:text-[#c4c4c4] focus:border-[#059669] disabled:bg-[#f8f8f8]"
                    />
                  </div>

                  <div className="border-t border-[#efeff3] px-8 py-6">
                    <div className="flex flex-col gap-4 sm:flex-row">
                      <button
                        type="button"
                        onClick={closeDeactivateModal}
                        disabled={isDeactivating}
                        className="flex-1 rounded-[16px] border border-[#E8E8E8] px-2 py-4 text-[14px] leading-none text-[#1e1e1e] hover:bg-[#f8f8f8] disabled:opacity-50"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeactivateFarmer()}
                        disabled={isDeactivating}
                        className="flex-1 rounded-[16px] border border-[#E8E8E8] px-2 py-4 text-[14px] leading-none text-[#ef4444] hover:bg-[#fff1f2] disabled:opacity-50"
                      >
                        {isDeactivating ? 'Deactivating...' : 'Deactivate'}
                      </button>
                    </div>
                  </div>
                </Dialog.Panel>
              </Transition.Child>
            </div>
          </div>
        </Dialog>
      </Transition>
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
      <div className="mb-3 ">{icon}</div>
      <p className="text-[13px] text-[#7a7a7a]">{title}</p>
      <p className="mt-1 text-[20px] font-semibold leading-none text-[#212121]">
        {error ? '--' : value}
      </p>
      {subtitle && !error && (
        <p className="mt-1 text-[11px] text-[#a0a0a0]">{subtitle}</p>
      )}
    </div>
  );
};

export default OrganizationFarmerManagement;
