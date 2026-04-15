import { Dialog, Menu, Transition } from '@headlessui/react';
import {
  FileText,
  MoreHorizontal,
  Sprout,
  UserRound,
  Wallet,
  X,
} from 'lucide-react';
import moment from 'moment';
import type { ReactNode } from 'react';
import { Fragment, useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';

import { Active_Loans_Icon, Outstanding_Balance_Icon, Total_Loan_Issued_Icon, Total_Loan_Repaid_Icon } from '@/components/iconSvgs';
import { nairaFormatter } from '@/features/Organization/FarmersManagement/organizationFarmerFormatters';
import {
  getOrganizationFarmerFinancingDetail,
  getOrganizationFarmerFinancingHistory,
  getOrganizationFarmerFinancingOverview,
} from '@/services/organization';
import type {
  GetOrganizationFarmerFinancingDetailResponse,
  GetOrganizationFarmerFinancingOverviewResponse,
  OrganizationFarmerFinancingHistoryRow,
} from '@/services/organization/type';

const FINANCING_PAGE_SIZE = 10;

const formatFinancingDate = (dateString: string | undefined): string => {
  if (!dateString) return 'N/A';
  return moment(dateString).format('D MMM, YYYY');
};

const getVisiblePageNumbers = (currentPage: number, totalPages: number): number[] => {
  const maxButtons = 5;
  if (totalPages <= maxButtons) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  let end = Math.min(totalPages, Math.max(currentPage + 2, maxButtons));
  let start = Math.max(1, end - maxButtons + 1);
  end = Math.min(totalPages, start + maxButtons - 1);
  start = Math.max(1, end - maxButtons + 1);
  return Array.from({ length: end - start + 1 }, (_, i) => start + i);
};

const isFinancingStatusActive = (status: string): boolean =>
  status.toLowerCase().includes('active');

interface OrganizationFarmerFinancingTabProps {
  farmerUserId: string;
  businessCode: string | null;
}

const OrganizationFarmerFinancingTab = ({
  farmerUserId,
  businessCode,
}: OrganizationFarmerFinancingTabProps) => {
  const [overview, setOverview] = useState<
    GetOrganizationFarmerFinancingOverviewResponse['data'] | null
  >(null);
  const [overviewError, setOverviewError] = useState<string | null>(null);
  const [rows, setRows] = useState<OrganizationFarmerFinancingHistoryRow[]>([]);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [financingPage, setFinancingPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(FINANCING_PAGE_SIZE);
  const [detailOpen, setDetailOpen] = useState<boolean>(false);
  const [detailLoading, setDetailLoading] = useState<boolean>(false);
  const [detailData, setDetailData] = useState<
    GetOrganizationFarmerFinancingDetailResponse['data'] | null
  >(null);

  // fetch financing overview and history
  const loadOverviewAndHistory = useCallback(async (): Promise<void> => {
    if (!farmerUserId || !businessCode) {
      setLoading(false);
      setOverview(null);
      setRows([]);
      setOverviewError(null);
      setHistoryError(null);
      return;
    }
    setLoading(true);
    setOverviewError(null);
    setHistoryError(null);
    try {
      const [ovRes, histRes] = await Promise.all([
        getOrganizationFarmerFinancingOverview({ farmerUserId, businessCode }),
        getOrganizationFarmerFinancingHistory({
          farmerUserId,
          businessCode,
          pageNumber: financingPage,
          pageSize: FINANCING_PAGE_SIZE,
        }),
      ]);

      if (!ovRes.succeeded) {
        setOverview(null);
        setOverviewError(ovRes.message || 'Unable to load financing overview.');
      } else {
        setOverview(ovRes.data);
      }

      if (!histRes.succeeded) {
        setRows([]);
        setHistoryError(histRes.message || 'Unable to load financing packages.');
        setTotalPages(1);
      } else {
        setRows(Array.isArray(histRes.data) ? histRes.data : []);
        const tp =
          typeof histRes.totalPages === 'number' && histRes.totalPages > 0
            ? histRes.totalPages
            : 1;
        setTotalPages(tp);
        if (typeof histRes.pageSize === 'number' && histRes.pageSize > 0) {
          setPageSize(histRes.pageSize);
        }
      }
    } catch (error) {
      console.error('Financing tab fetch failed', error);
      setOverview(null);
      setRows([]);
      setOverviewError('Unable to load financing overview.');
      setHistoryError('Unable to load financing packages.');
    } finally {
      setLoading(false);
    }
  }, [farmerUserId, businessCode, financingPage]);

  // fetch financing overview and history
  useEffect(() => {
    void loadOverviewAndHistory();
  }, [loadOverviewAndHistory]);

  const visiblePages = useMemo(
    () => getVisiblePageNumbers(financingPage, totalPages),
    [financingPage, totalPages],
  );

  // open detail for row
  const openDetailForRow = useCallback(
    async (row: OrganizationFarmerFinancingHistoryRow): Promise<void> => {
      if (row.id == null || !businessCode) {
        toast.error('Loan id not available');
        return;
      }
      setDetailOpen(true);
      setDetailLoading(true);
      setDetailData(null);
      try {
        const res = await getOrganizationFarmerFinancingDetail({
          id: row.id,
          businessCode,
        });
        if (!res.succeeded) {
          toast.error(res.message || 'Unable to load loan details.');
          setDetailOpen(false);
          return;
        }
        setDetailData(res.data);
      } catch (error) {
        console.error('getOrganizationFarmerFinancingDetail failed', error);
        toast.error('Unable to load loan details.');
        setDetailOpen(false);
      } finally {
        setDetailLoading(false);
      }
    },
    [businessCode],
  );

  // render overview metric
  const renderOverviewMetric = (
    label: string,
    icon: ReactNode,
    renderValue: () => ReactNode,
  ): React.ReactElement => (
    <div className="flex flex-col  gap-4 rounded-[16px] border border-[#e4e4e6] bg-white p-4">
      <div className="">
        {icon}
      </div>
      <div>
        <p className="text-[13px] text-[#686868]">{label}</p>
        {loading ? (
          <p className="mt-1 h-6 w-6 border-2 border-[#686868] border-dashed rounded-full animate-spin"></p>
        ) : (
          <div className="mt-1 text-[20px] font-semibold text-[#212121]">{renderValue()}</div>
        )}
      </div>
    </div>
  );

  if (!businessCode) {
    return (
      <div className=" mb-8 rounded-[16px] border border-[#e4e4e6] bg-white p-6">
        <p className="text-center text-[13px] text-[#686868]">
          Financing requires a business code. Select an organization context and try again.
        </p>
      </div>
    );
  }

  return (
    <div className=" mb-8 space-y-4">
      <div className="">
        {!loading && overviewError && (
          <p className="mb-4 text-[12px] text-[#D14343]">{overviewError}</p>
        )}

        <div className=" grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4 px-4">
          {renderOverviewMetric(
            'Total Loan Issued',
            <Total_Loan_Issued_Icon />,
            () => (overview ? nairaFormatter.format(overview.totalLoansIssued) : '—'),
          )}
          {renderOverviewMetric(
            'Active Loans',
            <Active_Loans_Icon />,
            () => (overview ? String(overview.totalActiveLoans) : '—'),
          )}
          {renderOverviewMetric(
            'Total Repaid',
            <Total_Loan_Repaid_Icon />,
            () => (overview ? nairaFormatter.format(overview.totalRepaid) : '—'),
          )}
          {renderOverviewMetric(
            'Outstanding Balance',
            <Outstanding_Balance_Icon />,
            () => (overview ? nairaFormatter.format(overview.totalOutstandingBalance) : '—'),
          )}
        </div>

        <div className="border-y border-[#efeff3] my-3 px-4 py-3">
          <p className="text-[15px] font-medium text-[#1e1e1e]">Active Financing Packages</p>
        </div>

        <div className="overflow-x-auto rounded-[12px] border border-[#efeff3] m-4">
          <table className="min-w-full">
            <thead className="bg-[#fafafa]">
              <tr>
                <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">S/n</th>
                <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">Loan name</th>
                <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">Amount</th>
                <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">Date issued</th>
                <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">Due date</th>
                <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">Repayment %</th>
                <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">Status</th>
                <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#efeff3]">
              {loading && (
                <tr>
                  <td className="p-6 text-center text-[13px] text-[#686868]" colSpan={8}>
                    Loading financing…
                  </td>
                </tr>
              )}
              {!loading && historyError && (
                <tr>
                  <td className="p-6 text-center text-[13px] text-[#D14343]" colSpan={8}>
                    {historyError}
                  </td>
                </tr>
              )}
              {!loading && !historyError && rows.length === 0 && (
                <tr>
                  <td className="p-6 text-center text-[13px] text-[#686868]" colSpan={8}>
                    No financing packages found.
                  </td>
                </tr>
              )}
              {!loading &&
                !historyError &&
                rows.map((row, index) => {
                  const sn = (financingPage - 1) * pageSize + index + 1;
                  const pct = Math.min(100, Math.max(0, row.repaymentPercentage));
                  const active = isFinancingStatusActive(row.status);
                  return (
                    <tr key={row.id ?? `${row.loanName}-${sn}`}>
                      <td className="px-4 py-3 text-[13px] text-[#1e1e1e]">{sn}</td>
                      <td className="px-4 py-3 text-[13px] font-medium text-[#1e1e1e]">{row.loanName}</td>
                      <td className="px-4 py-3 text-[13px] text-[#686868]">
                        {nairaFormatter.format(row.amount)}
                      </td>
                      <td className="px-4 py-3 text-[13px] text-[#686868]">
                        {formatFinancingDate(row.dateIssued)}
                      </td>
                      <td className="px-4 py-3 text-[13px] text-[#686868]">
                        {formatFinancingDate(row.dueDate)}
                      </td>
                      <td className="px-4 py-3 text-[13px] text-[#686868]">
                        <div className="flex items-center gap-2 min-w-[120px]">
                          <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#e4e4e6]">
                            <div
                              className="h-full rounded-full bg-[#059669]"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span>{pct}%</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-[13px]">
                        <span
                          className={`inline-flex items-center gap-1.5 font-medium ${active ? 'text-[#059669]' : 'text-[#686868]'
                            }`}
                        >
                          <span
                            className={`inline-block h-2 w-2 rounded-full ${active ? 'bg-[#059669]' : 'bg-[#a1a1aa]'
                              }`}
                          />
                          {row.status}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <Menu as="div" className="relative inline-block text-left">
                          <Menu.Button
                            type="button"
                            className="inline-flex rounded-[10px] border border-[#e4e4e6] p-2 text-[#686868] hover:bg-[#fafafa]"
                            aria-label="Row actions"
                          >
                            <MoreHorizontal className="h-4 w-4" />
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
                            <Menu.Items className="absolute right-0 z-20 mt-1 w-44 origin-top-right rounded-[12px] border border-[#e4e4e6] bg-white py-1 shadow-lg focus:outline-none">
                              <Menu.Item>
                                {({ active }) => (
                                  <button
                                    type="button"
                                    onClick={() => void openDetailForRow(row)}
                                    className={`${active ? 'bg-[#f1f1f3]' : ''
                                      } block w-full px-4 py-2 text-left text-[13px] text-[#1e1e1e]`}
                                  >
                                    View details
                                  </button>
                                )}
                              </Menu.Item>
                            </Menu.Items>
                          </Transition>
                        </Menu>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="mt-4 mb-10 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => setFinancingPage((p) => Math.max(1, p - 1))}
              disabled={financingPage <= 1 || loading}
              className="rounded-[10px] border border-[#e4e4e6] px-3 py-2 text-[13px] text-[#686868] disabled:cursor-not-allowed disabled:opacity-50"
            >
              Prev
            </button>
            {visiblePages.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setFinancingPage(p)}
                disabled={loading}
                className={`min-w-[36px] rounded-[10px] px-3 py-2 text-[13px] font-medium ${p === financingPage
                  ? 'bg-[#059669] text-white'
                  : 'border border-[#e4e4e6] text-[#686868] hover:bg-[#fafafa]'
                  } disabled:opacity-50`}
              >
                {p}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setFinancingPage((p) => Math.min(totalPages, p + 1))}
              disabled={financingPage >= totalPages || loading}
              className="rounded-[10px] border border-[#059669] bg-[#059669] px-3 py-2 text-[13px] text-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              Next
            </button>
          </div>
        )}
      </div>

      <Transition appear show={detailOpen} as={Fragment}>
        <Dialog as="div" className="relative z-50" onClose={() => setDetailOpen(false)}>
          <Transition.Child
            as={Fragment}
            enter="ease-out duration-300"
            enterFrom="opacity-0"
            enterTo="opacity-100"
            leave="ease-in duration-200"
            leaveFrom="opacity-100"
            leaveTo="opacity-0"
          >
            <div className="fixed inset-0 bg-black bg-opacity-40" />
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
                <Dialog.Panel className="w-full max-w-lg transform overflow-hidden rounded-[16px] bg-white p-6 shadow-xl">
                  <div className="mb-4 flex items-center justify-between">
                    <Dialog.Title className="text-[16px] font-semibold text-[#1e1e1e]">
                      Loan details
                    </Dialog.Title>
                    <button
                      type="button"
                      onClick={() => setDetailOpen(false)}
                      className="text-[#686868] hover:text-[#1e1e1e]"
                      aria-label="Close"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>
                  {detailLoading && (
                    <p className="text-[13px] text-[#686868]">Loading…</p>
                  )}
                  {!detailLoading && detailData && (
                    <div className="space-y-3 text-[13px]">
                      <div>
                        <p className="text-[#686868]">Loan name</p>
                        <p className="font-medium text-[#1e1e1e]">{detailData.loanName}</p>
                      </div>
                      <div>
                        <p className="text-[#686868]">Loan amount</p>
                        <p className="font-medium text-[#1e1e1e]">
                          {nairaFormatter.format(detailData.loanAmount)}
                        </p>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <p className="text-[#686868]">Date issued</p>
                          <p className="font-medium text-[#1e1e1e]">
                            {formatFinancingDate(detailData.dateIssued)}
                          </p>
                        </div>
                        <div>
                          <p className="text-[#686868]">Due date</p>
                          <p className="font-medium text-[#1e1e1e]">
                            {formatFinancingDate(detailData.dueDate)}
                          </p>
                        </div>
                      </div>
                      <div>
                        <p className="text-[#686868]">Interest rate</p>
                        <p className="font-medium text-[#1e1e1e]">{detailData.interestRate}%</p>
                      </div>
                    </div>
                  )}
                </Dialog.Panel>
              </Transition.Child>
            </div>
          </div>
        </Dialog>
      </Transition>
    </div>
  );
};

export default OrganizationFarmerFinancingTab;
