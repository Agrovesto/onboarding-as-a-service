/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable no-nested-ternary */
import { Banknote, Calendar, CreditCard, Eye, FileText, Plus, PlusCircle, Wallet, Wallet2Icon } from 'lucide-react';
import moment from 'moment';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';

//modals and drawers
import CreateWalletModal from '@/features/shared/Wallet/CreateWalletModal';
import TopUpWalletModal from '@/features/shared/Wallet/TopUpWalletModal';
import SendFundsModal from '@/features/shared/Wallet/SendFundsModal';
import BulkFundFarmersDrawer from '@/features/shared/Wallet/BulkFundFarmersDrawer';

import StatCard from '@/components/dashboard/StatCard';
import { sharedApis } from '@/services/shared';
import type { WalletSummaryResponse, WalletListItem, WalletTransactionItem } from '@/services/shared/type';
import { selectUser, selectOrganizations } from '@/states/slices/authReducer';
import { selectBusinessCode } from '@/states/slices/businessReducer';
import { Banknote_Plus_Icon, Money_Send_01_Icon } from '@/components/iconSvgs';
import { Provider_Icon_Paga, Provider_Icon_Palmpay, Provider_Icon_Etranzact, Provider_Icon_Momo, Provider_Icon_Opay, Total_Wallet_Balance_Icon } from '@/assets/images';
import WalletTransactionTable from '@/components/ui/WalletTransactionTable';

// Helper function to return the matching image src based on provider type
export function getWalletProviderIconSrc(walletType: string): string | null {
  const type = walletType?.toUpperCase() ?? '';
  switch (type) {
    case 'MOMO':
      return Provider_Icon_Momo;
    case 'PAGA':
      return Provider_Icon_Paga;
    case 'OPAY':
      return Provider_Icon_Opay;
    case 'PALMPAY':
      return Provider_Icon_Palmpay;
    case 'ETRANZACT':
      return Provider_Icon_Etranzact;
    case 'ETRANSACT'://!to account for potential name mismatch
      return Provider_Icon_Etranzact;
    default:
      return null;
  }
}

function walletTypeDisplayName(walletType: string): string {
  const map: Record<string, string> = {
    MTN_MOMO: 'MoMo',
    PAGA: 'Paga',
    OPAY: 'Opay',
    PALMPAY: 'Palmpay',
    ETRANZACT: 'Etranzact',
    ETRANSACT: 'Etransact',//!to account for potential name mismatch
    FLUTTERWAVE: 'Flutterwave Wallet',
  };
  return map[walletType?.toUpperCase() ?? ''] ?? walletType ?? 'Wallet';
}

export function walletDisplayName(w: WalletListItem): string {
  const name = w.providerName.trim();
  if (name && name.length > 0) return name;
  if (w.walletType?.trim()) return walletTypeDisplayName(w.walletType);
  return 'Wallet';
}

export function formatWalletBalance(w: WalletListItem): string {
  const n = Number(w.walletBalance) || 0;
  if (w.currency === 'NGN') return `₦${n.toLocaleString('en-NG')}`;
  return `${w.currency} ${n.toLocaleString('en-NG')}`;
}

const AgentWalletPage = () => {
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
  const [sendFundsModalOpen, setSendFundsModalOpen] = useState(false);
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

  const formatDate = (dateStr: string) => {
    if (!dateStr) return 'N/A';
    return moment(dateStr).format('DD MMM YYYY');
  };

  return (
    <div className="w-full ">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6 p-4 lg:p-6">
        <div>
          <p className="text-[#686868] text-[16px] mt-1">
            Manage your balances, pay for inputs, and transfer funds securely
          </p>
        </div>
        <div className="flex items-center gap-2">
          {activeTab === 'wallets' && (
            <button
              type="button"
              onClick={() => setBulkFundFarmersDrawerOpen(true)}
              className="flex items-center gap-2 px-4 py-3 border border-[#e4e4e6] rounded-[16px] text-[#686868] text-[14px] font-medium hover:bg-[#f1f1f3] transition-colors"
            >
              <Money_Send_01_Icon className="w-4 h-4" />
              Bulk Fund Farmer
            </button>
          )}
          <button
            type="button"
            onClick={() => { setTopUpModalOpen(true); setDefaultTopupId(undefined); }}
            className="flex items-center gap-2 px-4 py-3 border border-[#e4e4e6] rounded-[16px] text-[#686868] text-[14px] font-medium hover:bg-[#f1f1f3] transition-colors"
          >
            <Banknote_Plus_Icon className="w-4 h-4" />
            Top Up Wallet
          </button>
          <button
            type="button"
            onClick={() => setCreateModalOpen(true)}
            className="flex items-center gap-2 bg-[#059669] text-white rounded-[16px] px-4 py-3 text-[14px] font-medium hover:bg-[#047857] transition-colors"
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
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6 p-4 lg:p-6">
            <StatCard
              title="Total Wallet Balance"
              value={`₦${totalBalance.toLocaleString('en-NG')}`}
              icon={<Wallet className="w-4 h-4 text-[#686868]" />}
              footer={<span className="text-[#686868] text-[13px]">Across all wallets</span>}
            />
          </div>

          <div className="bg-white border-t border-[#e4e4e6] overflow-hidden">
            <div className="flex h-[57px] items-center justify-between border-b border-[#e4e4e6] px-2">
              <div className="flex h-full items-center">
                {(['wallets', 'history'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setActiveTab(tab)}
                    className={`h-full border-b-2 px-4 text-[13px] font-medium transition-colors ${
                      activeTab === tab
                        ? 'border-[#059669] text-[#059669]'
                        : 'border-transparent text-[#686868] hover:text-[#1e1e1e]'
                    }`}
                  >
                    {tab === 'wallets' ? 'Wallets' : 'Transaction History'}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                {activeTab !== 'wallets' && (
                  <button
                    type="button"
                    onClick={() => setSendFundsModalOpen(true)}
                    className="flex items-center gap-2 rounded-[16px] border border-[#e4e4e6] px-4 py-2 text-[14px] font-medium text-[#686868] transition-colors hover:bg-[#f1f1f3]"
                  >
                    <Money_Send_01_Icon className="h-4 w-4" />
                    Send Funds
                  </button>
                )}
              </div>
            </div>

            <div className="p-4 lg:p-6">
              {activeTab === 'wallets' && (
                <>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-[13px] border-separate border-spacing-0">
                      <thead className="text-[#686868] bg-[#FAFAFA]">
                        <tr>
                          <th className="py-3 pl-4 pr-4 border-y border-l border-[#E4E4E6] rounded-l-xl">S/n</th>
                          <th className="py-3 pr-4 border-y border-[#E4E4E6]">Wallet Name</th>
                          <th className="py-3 pr-4 border-y border-[#E4E4E6]">Current Balance</th>
                          <th className="py-3 pr-4 border-y border-[#E4E4E6]">Status</th>
                          <th className="py-3 pr-4 border-y border-[#E4E4E6]">Date Added</th>
                          <th className="py-3 pr-4 border-y border-r border-[#E4E4E6] rounded-r-xl">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {wallets.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="py-8 text-center text-[#686868]">
                              No wallets yet. Create a wallet to get started.
                            </td>
                          </tr>
                        ) : (
                          wallets.map((w, idx) => {
                            const walletType = walletDisplayName(w);
                            const iconSrc = getWalletProviderIconSrc(walletType || '');
                            const isActive = (w as any).isActive ?? true;

                            return (
                              <tr key={w.id} className="border-b border-[#efeff3] hover:bg-[#fafafa]">
                                <td className="py-3 pl-4 pr-4 text-[#686868]">{idx + 1}</td>
                                <td className="py-3 pr-4 text-[#1e1e1e] font-medium">
                                  <div className="flex items-center gap-2">
                                    {iconSrc ? (
                                      <img
                                        src={iconSrc}
                                        alt={w.walletType || ''}
                                        className="w-5 h-5 object-contain rounded-full"
                                      />
                                    ) : (
                                      <img
                                        src={Total_Wallet_Balance_Icon}
                                        alt={w.walletType || ''}
                                        className="w-8 h-8 object-contain rounded-full"
                                      />
                                    )}
                                    <span>{walletDisplayName(w)}</span>
                                  </div>
                                </td>
                                <td className="py-3 pr-4 text-[#686868]">
                                  {formatWalletBalance(w)}
                                </td>
                                <td className="py-3 pr-4">
                                  <span
                                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[12px] font-medium ${
                                      isActive
                                        ? 'bg-[#E6F4EA] text-[#059669]'
                                        : 'bg-[#F1F1F3] text-[#686868]'
                                    }`}
                                  >
                                    <span
                                      className={`w-1.5 h-1.5 rounded-full ${
                                        isActive ? 'bg-[#059669]' : 'bg-[#686868]'
                                      }`}
                                    />
                                    {isActive ? 'Active' : 'Inactive'}
                                  </span>
                                </td>
                                <td className="py-3 pr-4 text-[#686868]">
                                  {w.createdAt ? formatDate(w.createdAt) : 'N/A'}
                                </td>
                                <td className="py-3 flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setTopUpModalOpen(true);
                                      setDefaultTopupId(w.id);
                                    }}
                                    className="flex items-center gap-1 px-3 py-2 border border-[#e4e4e6] rounded-[12px] text-[#686868] text-[13px] hover:bg-[#f1f1f3]"
                                  >
                                    <Banknote_Plus_Icon className="w-4 h-4" />
                                    Top Up
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => navigate(`/agent/wallet/${w.id}`)}
                                    className="flex items-center gap-1 px-3 py-2 border border-[#e4e4e6] rounded-[12px] text-[#686868] text-[13px] hover:bg-[#f1f1f3]"
                                  >
                                    <Eye className="w-4 h-4" />
                                    View Details
                                  </button>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </>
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

      <SendFundsModal
        isOpen={sendFundsModalOpen}
        wallets={wallets}
        onClose={() => setSendFundsModalOpen(false)}
        onSuccess={() => {
          setSendFundsModalOpen(false);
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

export default AgentWalletPage;