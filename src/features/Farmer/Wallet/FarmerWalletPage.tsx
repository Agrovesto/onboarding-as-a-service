/* eslint-disable @typescript-eslint/no-unsafe-assignment */
 
import { Banknote, PlusCircle } from 'lucide-react';
import moment from 'moment';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useSelector } from 'react-redux';

// components
import StatCard from '@/components/dashboard/StatCard';
import { Calendar05Icon, Invoice01Icon, Payment1Icon, Wallet02Icon } from '@/components/iconSvgs';
import AppTable, { AppTableColumn } from '@/components/ui/AppTable';
import WalletListTable from '@/components/ui/WalletListTable';
import WalletTransactionTable from '@/components/ui/WalletTransactionTable';
import SelfPayModal from '@/features/shared/InputFinancing/components/SelfPayModal';
import CreateWalletModal from '@/features/shared/Wallet/CreateWalletModal';
import TopUpWalletModal from '@/features/shared/Wallet/TopUpWalletModal';
// services & state
import { farmerApis } from '@/services/farmer';
import { InputObligationItem } from '@/services/farmer/type';
import { getSubscribersForInputFinancing } from '@/services/organization/input-financing/inputfinancing.service';
import { sharedApis } from '@/services/shared';
import { SubscriberType, WalletListItem, WalletSummaryResponse, WalletTransactionItem } from '@/services/shared/type';
import {
  selectUser,
  selectActiveOrganizationCode,
  selectCurrentLoggedInUserRole,
} from '@/states/slices/authReducer';
import { selectBusinessCode } from '@/states/slices/businessReducer';

/**
 * Builds a lookup of package name -> subscriptionId for the signed-in farmer.
 *
 * `/farmer/input-obligations` returns no subscription identifier, so the id the
 * repayment endpoints require is recovered from the subscribers list, which is
 * the same source the Financing screens use.
 *
 * @param params - Scoped params for the get-subscribers endpoint.
 * @param subscriberUserId - Signed-in farmer's user id.
 * @returns Map keyed by normalized package name.
 */
const fetchSubscriptionIdsByPackageName = async (
  params: { businessCode: string; organizationCode: string; currentLoggedInUserRole: string },
  subscriberUserId: string,
): Promise<Map<string, number>> => {
  const lookup = new Map<string, number>();
  const response = await getSubscribersForInputFinancing({
    ...params,
    viewType: SubscriberType.ALL,
    pageNumber: 1,
    pageSize: 100,
  });
  if (!response.succeeded || !Array.isArray(response.data)) return lookup;

  for (const subscriber of response.data) {
    if (subscriber.subscriberUserId !== subscriberUserId) continue;
    const key = subscriber.packageName.trim().toLowerCase();
    const id = Number(subscriber.subscriptionId);
    // Keep the first (most recent) subscription when a package was subscribed to twice.
    if (key && Number.isFinite(id) && id > 0 && !lookup.has(key)) {
      lookup.set(key, id);
    }
  }
  return lookup;
};

const PackageNameCell = ({ name }: { name: string }) => (
  <span className="text-[#1e1e1e] font-normal">{name}</span>
);

const FarmerWalletPage = () => {
  const businessCode = useSelector(selectBusinessCode);
  const user = useSelector(selectUser);
  const organizationCode = useSelector(selectActiveOrganizationCode);
  const currentLoggedInUserRole = useSelector(selectCurrentLoggedInUserRole);
  const [wallets, setWallets] = useState<WalletListItem[]>([]);
  const [summary, setSummary] = useState<WalletSummaryResponse | null>(null);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loadingTxns, setLoadingTxns] = useState(false);
  const [loading, setLoading] = useState(true);

  // obligations state
  const [obligations, setObligations] = useState<InputObligationItem[]>([]);
  const [loadingObligations, setLoadingObligations] = useState(false);

  const [activeTab, setActiveTab] = useState<'wallets' | 'obligations' | 'history'>('wallets');
  const [defaultTopupId, setDefaultTopupId] = useState<number | undefined>(undefined);

  // modal states
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [topUpModalOpen, setTopUpModalOpen] = useState(false);
  const [selfPayModalOpen, setSelfPayModalOpen] = useState(false);
  const [selfPayObligation, setSelfPayObligation] = useState<InputObligationItem | null>(null);

  const handleRecordRepaymentClick = (obligation: InputObligationItem) => {
    setSelfPayObligation(obligation);
    setSelfPayModalOpen(true);
  };

  const handleSelfPaySuccess = () => {
    void fetchObligations();
    void fetchWallets();
    void fetchSummary();
  };

  const bizCode = businessCode ?? import.meta.env.VITE_BSCD ?? '';

  const resolveObligationSubscriptionId = (
    obligation: InputObligationItem | null,
  ): number | null => {
    if (obligation == null) return null;
    const subscriptionId = Number(obligation.subscriptionId ?? obligation.id);
    return Number.isFinite(subscriptionId) && subscriptionId > 0 ? subscriptionId : null;
  };

  const fetchWallets = useCallback(async () => {
    if (!bizCode) return;
    try {
      const body = await sharedApis.getUserWallets({
        businessCode: bizCode,
        userId: user?.id ?? '',
      });
      const raw = body.data;
      const list = Array.isArray(raw) ? raw : [];
      setWallets(list);
    } catch (error) {
      console.error('Error fetching wallets:', error);
      toast.error('Failed to load wallets');
      setWallets([]);
    }
  }, [bizCode, user?.id]);

  const fetchSummary = useCallback(async () => {
    if (!bizCode || !user?.id) return;
    try {
      const response = await sharedApis.getWalletSummary({
        businessCode: bizCode,
        organizationCode,
        userId: user.id,
      });
      const data = (response as { data?: WalletSummaryResponse }).data ?? response;
      if (data && typeof data === 'object') setSummary(data as WalletSummaryResponse);
    } catch {
      setSummary(null);
    }
  }, [bizCode, user?.id, organizationCode]);

  const fetchObligations = useCallback(async () => {
    if (!bizCode) return;
    setLoadingObligations(true);
    try {
      const userId = user?.id ?? '';
      const response = await farmerApis.getFarmerInputObligations({ businessCode: bizCode, userId });
      const rawData = response.data;
      const rows = (Array.isArray(rawData) ? rawData : []) as InputObligationItem[];

      // The obligations payload carries no subscription id, so resolve it by package name.
      let subscriptionIdsByPackageName = new Map<string, number>();
      if (organizationCode && userId) {
        try {
          subscriptionIdsByPackageName = await fetchSubscriptionIdsByPackageName(
            { businessCode: bizCode, organizationCode, currentLoggedInUserRole },
            userId,
          );
        } catch (lookupError) {
          // Non-fatal: the table still renders, only Record Repayment is unavailable.
          console.error('Failed to resolve obligation subscription ids', lookupError);
        }
      }

      const list = rows.map((obligation) => {
        const fromPayload = Number(obligation.subscriptionId ?? obligation.id);
        const resolved =
          Number.isFinite(fromPayload) && fromPayload > 0
            ? fromPayload
            : subscriptionIdsByPackageName.get(obligation.name.trim().toLowerCase());
        return {
          ...obligation,
          subscriptionId: resolved ?? obligation.subscriptionId,
          id: resolved ?? obligation.id,
        };
      });
      setObligations(list);
    } catch (error) {
      console.error('Error fetching input obligations:', error);
      toast.error('Failed to load input obligations');
      setObligations([]);
    } finally {
      setLoadingObligations(false);
    }
  }, [bizCode, user?.id, organizationCode, currentLoggedInUserRole]);

  const [currentTransactionPage, setCurrentTransactionPage] = useState<number>(1);
  const [totalTransactionPages, setTotalTransactionPages] = useState<number>(1);
  const PAGE_SIZE = 5;

  const fetchTransactions = useCallback(
    async (page: number = 1) => {
      if (!bizCode || wallets.length === 0) return;
      setLoadingTxns(true);
      try {
        const primaryWalletId = wallets[0].id;
        const res = await sharedApis.getWalletTransactions({
          businessCode: bizCode,
          id: primaryWalletId,
          pageNumber: page,
          pageSize: PAGE_SIZE,
        });

        const list: WalletTransactionItem[] = res?.data;
        setTotalTransactionPages(res.totalPages && res.totalPages > 0 ? res.totalPages : 1);

        const formatted = list.map((tx) => ({
          id: tx.transactionId,
          type: tx.transactionType?.toLowerCase() === 'credit' ? 'Credit' : 'Debit',
          amount: `₦${(tx.amount || 0).toLocaleString('en-NG')}`,
          description: tx.description || 'Transaction',
          date: tx.timestamp ? moment(tx.timestamp).format('DD MMM YYYY, hh:mm A') : 'N/A',
          balanceAfter: `₦${(tx.balanceAfter || 0).toLocaleString('en-NG')}`,
        }));

        setTransactions(formatted);
      } catch (error) {
        console.error('Error fetching transactions:', error);
        toast.error('Failed to load wallet transactions');
        setTransactions([]);
      } finally {
        setLoadingTxns(false);
      }
    },
    [bizCode, wallets]
  );

  useEffect(() => {
    if (activeTab === 'history') {
      void fetchTransactions(currentTransactionPage);
    } else if (activeTab === 'obligations') {
      void fetchObligations();
    }
  }, [activeTab, currentTransactionPage, fetchTransactions, fetchObligations]);

  const handlePageChange = (newPage: number) => {
    setCurrentTransactionPage(newPage);
  };

  useEffect(() => {
    setLoading(true);
    void Promise.all([fetchWallets(), fetchSummary()]).finally(() => setLoading(false));
  }, [fetchWallets, fetchSummary]);

  const totalBalance =
    summary?.totalBalance ??
    wallets.reduce((sum, w) => sum + (Number(w.walletBalance) || 0), 0);
  const outstandingDebt = summary?.outstandingInputDebt ?? 0;
  const nextRepayment = summary?.nextRepaymentDue ?? 0;

  const handleTopUpClick = (walletId: number) => {
    setTopUpModalOpen(true);
    setDefaultTopupId(walletId);
  };

  const obligationColumns: AppTableColumn<InputObligationItem>[] = [
    {
      key: 'name',
      header: 'Package Name',
      accessor: (row) => <PackageNameCell name={row.name} />,
    },
    {
      key: 'totalCost',
      header: 'Total Cost',
      accessor: (row) => `₦${(row.totalCost || 0).toLocaleString('en-NG')}`,
    },
    {
      key: 'amountPaid',
      header: 'Amount Paid',
      accessor: (row) => `₦${(row.amountPaid || 0).toLocaleString('en-NG')}`,
    },
    {
      key: 'remainigBalance',
      header: 'Remaining Balance',
      accessor: (row) => `₦${(row.remainingBalance || 0).toLocaleString('en-NG')}`,
    },
    {
      key: 'repaymentProgress',
      header: 'Repayment Progress',
      render: (row) => {
        const progress = Math.min(100, Math.max(0, row.repaymentProgress || 0));
        return (
          <div className="flex items-center gap-3 min-w-[140px]">
            <div className="w-24 bg-[#E4E4E6] rounded-full h-2 overflow-hidden">
              <div
                className="bg-[#059669] h-2 rounded-full transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
            <span className="text-[12px] text-[#686868] whitespace-nowrap">
              {progress}% repaid
            </span>
          </div>
        );
      },
    },
    {
      key: 'action',
      header: 'Action',
      headerClassName: 'text-right pr-4',
      cellClassName: 'text-right pr-4',
      render: (row) => (
        <button
          type="button"
          onClick={() => handleRecordRepaymentClick(row)}
          disabled={
            (row.remainingBalance ?? 0) <= 0 ||
            resolveObligationSubscriptionId(row) == null
          }
          title={
            resolveObligationSubscriptionId(row) == null
              ? 'Subscription details unavailable for this package.'
              : undefined
          }
          className="inline-flex items-center gap-2 px-3 py-1.5 border border-[#E4E4E6] rounded-[10px] text-[13px] font-medium text-[#1e1e1e] hover:bg-[#F4F4F5] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Payment1Icon color='#686868' className="w-4 h-4 text-[#686868]" />
          Record Repayment
        </button>
      ),
    },
  ];
  const TAB_LABELS: Record<'wallets' | 'obligations' | 'history', string> = {
    wallets: 'Wallets',
    obligations: 'Input Obligations',
    history: 'Transaction History',
  };

  return (
    <div className="w-full">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-4 lg:p-6 pb-0 lg:pb-0 bg-[#fcfcfc]">
        <div>
          <p className="text-[#686868] text-[16px] mt-1">
            Manage your balances, pay for inputs, and transfer funds securely
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setTopUpModalOpen(true);
              setDefaultTopupId(undefined);
            }}
            className="flex items-center gap-2 px-4 py-3 border border-[#e4e4e6] rounded-[16px] text-[#686868] text-[14px] font-medium hover:bg-[#f1f1f3] transition-colors"
          >
            <Banknote className="w-4 h-4" />
            Top Up Wallet
          </button>
          <button
            type="button"
            onClick={() => setCreateModalOpen(true)}
            className="flex items-center gap-2 bg-[#059669] border border-[#10D194] text-white rounded-[16px] px-4 py-3 text-[14px] font-medium hover:bg-[#047857] transition-colors"
          >
            <PlusCircle className="w-4 h-4 text-white" />
            Create Wallet
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-[#059669]" />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 lg:p-6 bg-[#fcfcfc]">
            <StatCard
              title="Total Wallet Balance"
              value={`₦${totalBalance.toLocaleString('en-NG')}`}
              icon={<Wallet02Icon color="#AC7F5E" className="w-4 h-4 text-[#686868]" />}
              icon_bg_color="bg-[#F6EFEA]"
              footer={<span className="text-[#686868] text-[13px]">Across all wallets</span>}
            />
            <StatCard
              title="Outstanding Input Debt"
              value={`₦${outstandingDebt.toLocaleString('en-NG')}`}
              icon={<Invoice01Icon color="#2E5A6B" className="w-4 h-4 text-[#686868]" />}
              icon_bg_color="bg-[#EAF3F6]"
              footer={<span className="text-[#686868] text-[13px]">Outstanding balance from packages</span>}
            />
            <StatCard
              title="Next Repayment Due"
              value={`₦${nextRepayment.toLocaleString('en-NG')}`}
              icon={<Calendar05Icon color="#5C2E6B" className="w-4 h-4 text-[#686868]" />}
              icon_bg_color="bg-[#F3EAF6]"
              footer={<span className="text-[#686868] text-[13px]">Scheduled automatic deduction</span>}
            />
          </div>

          <div className="bg-white border-t border-[#e4e4e6] overflow-hidden">
            <div className="flex border-b border-[#e4e4e6]">
              {(['wallets', 'obligations', 'history'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveTab(tab)}
                  className={`px-4 py-5 text-[13px] font-medium border-b-2 transition-colors ${
                    activeTab === tab
                      ? 'border-[#059669] text-[#059669]'
                      : 'border-transparent text-[#686868] hover:text-[#1e1e1e]'
                  }`}
                >
                  {TAB_LABELS[tab]}
                </button>
              ))}
            </div>

            <div className="p-4 lg:p-6">
              {activeTab === 'wallets' && (
                <WalletListTable
                  wallets={wallets}
                  isLoading={loading}
                  onTopUpClick={handleTopUpClick}
                  getViewDetailsPath={(walletId) => `/farmer/wallet/${walletId}`}
                />
              )}

              {activeTab === 'obligations' && (
                <div>
                  <p className="text-[#686868] text-[13px] mb-4">
                    Breakdown of inputs received and repayment progress.
                  </p>

                  <AppTable<InputObligationItem>
                    showSerialNumber
                    columns={obligationColumns}
                    data={obligations}
                    rowKey={(row) => row.id}
                    isLoading={loadingObligations}
                    loadingMessage="Loading input obligations..."
                    emptyMessage="No input obligations data available."
                  />
                </div>
              )}

              {activeTab === 'history' && (
                <div>
                  <p className="text-[#686868] text-[13px] mb-4">
                    All wallet credits, deductions, and repayments.
                  </p>
                  <div className="overflow-x-auto">
                    {loadingTxns ? (
                      <div className="flex items-center justify-center py-12">
                        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-[#059669]" />
                      </div>
                    ) : (
                      <WalletTransactionTable
                        transactions={transactions}
                        pageSize={PAGE_SIZE}
                        currentPage={currentTransactionPage}
                        totalPages={totalTransactionPages}
                        onPageChange={handlePageChange}
                        isLoading={loadingTxns}
                        paginationVariant="numbered"
                      />
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </>
      )}

      <CreateWalletModal
        isOpen={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        onSuccess={() => {
          setCreateModalOpen(false);
          void fetchWallets();
          void fetchSummary();
        }}
      />

      <TopUpWalletModal
        isOpen={topUpModalOpen}
        wallets={wallets}
        defaultWalletId={defaultTopupId}
        onClose={() => setTopUpModalOpen(false)}
        onSuccess={() => {
          setTopUpModalOpen(false);
          void fetchWallets();
          void fetchSummary();
        }}
      />
      <SelfPayModal
        isOpen={selfPayModalOpen}
        mode="repayment"
        businessCode={bizCode}
        subscriptionId={resolveObligationSubscriptionId(selfPayObligation)}
        subscriberUserId={user?.id ?? null}
        packageName={selfPayObligation?.name}
        suggestedAmount={selfPayObligation?.remainingBalance ?? 0}
        maxAmount={selfPayObligation?.remainingBalance ?? undefined}
        onClose={() => {
          setSelfPayModalOpen(false);
          setSelfPayObligation(null);
        }}
        onSuccess={() => {
          setSelfPayModalOpen(false);
          setSelfPayObligation(null);
          handleSelfPaySuccess();
        }}
      />
    </div>
  );
};

export default FarmerWalletPage;