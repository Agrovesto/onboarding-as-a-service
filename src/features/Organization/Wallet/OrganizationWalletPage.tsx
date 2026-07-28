/* eslint-disable @typescript-eslint/no-unsafe-assignment */

import { Banknote, PlusCircle } from 'lucide-react';
import moment from 'moment';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';

//modals and drawers
import StatCard from '@/components/dashboard/StatCard';
import { Agreement_01_Icon, Download_06_Icon, Money_Send_01_Icon, Upload_06_Icon, Wallet_02_Icon } from '@/components/iconSvgs';
import WalletListTable from '@/components/ui/WalletListTable';
import BulkFundFarmersDrawer from '@/features/shared/Wallet/BulkFundFarmersDrawer';
import CreateWalletModal from '@/features/shared/Wallet/CreateWalletModal';
import TopUpWalletModal from '@/features/shared/Wallet/TopUpWalletModal';
import { sharedApis } from '@/services/shared';
import { WalletListItem, WalletSummaryResponse, WalletTransactionItem } from '@/services/shared/type';
import { selectUser, selectOrganizations } from '@/states/slices/authReducer';
import { selectBusinessCode } from '@/states/slices/businessReducer';

const OrganizationWalletPage = () => {
  const navigate = useNavigate();
  const businessCode = useSelector(selectBusinessCode);
  const user = useSelector(selectUser);
  const organizations = useSelector(selectOrganizations);
  const [wallets, setWallets] = useState<WalletListItem[]>([]);
  const [summary, setSummary] = useState<WalletSummaryResponse | null>(null);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loadingTxns, setLoadingTxns] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'wallets' | 'obligations' | 'history'>('wallets');
  const [defaultTopupId, setDefaultTopupId] = useState<number | undefined>(undefined);

  //modal states
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [topUpModalOpen, setTopUpModalOpen] = useState(false);
  const [bulkFundFarmersDrawerOpen, setBulkFundFarmersDrawerOpen] = useState(false);

  const bizCode = businessCode ?? import.meta.env.VITE_BSCD ?? '';
  const organizationCode = organizations[0]?.organizationCode ?? '';

  const fetchWallets = useCallback(async () => {
    if (!bizCode) return;
    try {
      const body = (await sharedApis.getUserWallets({
        businessCode: bizCode,
        userId: user?.id ?? '',
      }));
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

  const [currentTransactionPage, setCurrentTransactionPage] = useState<number>(1);
  const [totalTransactionPages, setTotalTransactionPages] = useState<number>(1);
  const PAGE_SIZE = 5;

  const fetchTransactions = useCallback(async (page: number = 1) => {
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

      const list: WalletTransactionItem[] = res?.data ?? [];
      setTotalTransactionPages(res?.totalPages && res.totalPages > 0 ? res.totalPages : 1);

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
  }, [bizCode, wallets]);

  useEffect(() => {
    if (activeTab === 'history') {
      void fetchTransactions(currentTransactionPage);
    }
  }, [activeTab, currentTransactionPage, fetchTransactions]);

  const handlePageChange = (newPage: number) => {
    setCurrentTransactionPage(newPage);
  };

  useEffect(() => {
    setLoading(true);
    void Promise.all([fetchWallets(), fetchSummary()]).finally(() => setLoading(false));
  }, [fetchWallets, fetchSummary]);

  useEffect(() => {
    if (activeTab === 'history') {
      void fetchTransactions();
    }
  }, [activeTab, fetchTransactions]);

  const totalBalance =
    summary?.totalBalance ??
    wallets.reduce((sum, w) => sum + (Number(w.walletBalance) || 0), 0);
  const outstandingDebt = summary?.outstandingInputDebt ?? 0;
  const nextRepayment = summary?.nextRepaymentDue ?? 0;

  return (
    <div className="w-full ">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-4 lg:p-6 pb-0 lg:pb-0 bg-[#fcfcfc]">
        <div>
          <p className="text-[#686868] text-[16px] mt-1">
            Control repayment wallets and track financing inflows and payouts.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {activeTab === 'wallets' && (
            <button
              type="button"
              onClick={() => setBulkFundFarmersDrawerOpen(true)}
              className="flex items-center gap-2 px-4 py-3 bg-white border border-[#e4e4e6] rounded-[16px] text-[#686868] text-[14px] font-medium hover:bg-[#f1f1f3] transition-colors"
            >
              <Money_Send_01_Icon className="w-4 h-4" />
              Bulk Fund Farmer
            </button>
          )}
          <button
            type="button"
            onClick={() => { setTopUpModalOpen(true); setDefaultTopupId(undefined); }}
            className="flex items-center gap-2 px-4 py-3 bg-white border border-[#e4e4e6] rounded-[16px] text-[#686868] text-[14px] font-medium hover:bg-[#f1f1f3] transition-colors"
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
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 p-4 lg:p-6 bg-[#fcfcfc]">
            <StatCard
              title="Total Wallet Balance"
              value={`₦${totalBalance.toLocaleString('en-NG')}`}
              icon={<Wallet_02_Icon color="#AC7F5E" className="w-4 h-4 text-[#686868]" />}
              icon_title_vertical={true}
              icon_bg_color="bg-[#F6EFEA]"
            />
            <StatCard
              title="Pending Settlement"
              value={`₦${outstandingDebt.toLocaleString('en-NG')}`}
              icon={<Agreement_01_Icon color="#2E5A6B" className="w-4 h-4 text-[#2E5A6B]" />}
              icon_title_vertical={true}
              icon_bg_color="bg-[#EAF3F6]"
            />
            <StatCard
              title="Total Inflow"
              value={`₦${nextRepayment.toLocaleString('en-NG')}`}
              icon={<Download_06_Icon color="#2E5A6B" className="w-4 h-4 text-[#2E5A6B]" />}
              icon_title_vertical={true}
              icon_bg_color="bg-[#EAF3F6]"
            />
            <StatCard
              title="Total Outflows"
              value={`₦${nextRepayment.toLocaleString('en-NG')}`}
              icon={<Upload_06_Icon color="#2E5A6B" className="w-4 h-4 text-[#2E5A6B]" />}
              icon_title_vertical={true}
              icon_bg_color="bg-[#EAF3F6]"
            />
          </div>

          <div className="bg-white border border-[#e4e4e6]  overflow-hidden">
            <div className="flex border-b border-[#e4e4e6]">
              {(['wallets'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveTab(tab)}
                  className='px-4 py-5 text-[13px] font-medium border-b-2 transition-colors border-transparent text-[#686868] hover:text-[#1e1e1e]'
                >
                  {tab === 'wallets' && 'Wallets'}
                </button>
              ))}
            </div>

            <div className="p-4 lg:p-6">
              {activeTab === 'wallets' && (
                <WalletListTable
                  wallets={wallets}
                  isLoading={loading}
                  variant="extended"
                  getViewDetailsPath={(id) => `/organization/wallet/${id}`}
                />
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

      <BulkFundFarmersDrawer
        isOpen={bulkFundFarmersDrawerOpen}
        onClose={() => setBulkFundFarmersDrawerOpen(false)}
        onSuccess={() => void fetchWallets()}
        wallets={wallets}
      />
    </div>
  );
};

export default OrganizationWalletPage;
