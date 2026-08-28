import { ChevronDownIcon, ChevronRight, Copy, LockIcon } from 'lucide-react';
import moment from 'moment';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useSelector } from 'react-redux';
import { Link, useParams } from 'react-router-dom';

import BankTransferModal from './Banktransfermodal';
import ChangeWalletPinModal from './ChangeWalletPinModal';
import TopUpWalletModal from './TopUpWalletModal';
import WalletTransferModal from './WalletTransferModal';

import { ArrowDataTransferHorizontalIcon, BanknotePlusIcon, MoneySend01Icon, WalletStackIcon } from '@/components/iconSvgs';
import WalletTransactionTable, { DEFAULT_TRANSACTION_FILTERS, Transaction, TransactionFilters } from '@/components/ui/WalletTransactionTable';
import type { TransactionExportFormat } from '@/components/ui/WalletTransactionTable';
import { useExportAllPages } from '@/hooks/useExportAllPages';
import { agentManagementApis } from '@/services/agent';
import { sharedApis } from '@/services/shared';
import type { WalletListItem, WalletSummaryResponse, WalletTransactionItem } from '@/services/shared/type';
import { selectActiveRole, selectActiveOrganizationCode, selectUser } from '@/states/slices/authReducer';
import { selectBusinessCode } from '@/states/slices/businessReducer';
import { exportRowsToCsv } from '@/utils/exportRowsToCsv';
import { exportTableToPdf } from '@/utils/exportTableToPdf';
import { walletDisplayName } from '@/utils/wallets';

interface LinkedPackage {
  id: number;
  packageName: string;
  activeLoans: number;
  outstandingPortfolio: number;
}

/** NGN with two decimals (matches design: ₦120,000.00). */
function formatNgnDetailed(amount: number): string {
  const n = Number(amount) || 0;
  return `₦${n.toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

const WalletOverviewPage = () => {
  const { walletId } = useParams<{ walletId: string }>();
  const businessCode = useSelector(selectBusinessCode);
  const user = useSelector(selectUser);
  const organizationCode = useSelector(selectActiveOrganizationCode);
  const [wallet, setWallet] = useState<WalletListItem | null>(null);
  const [summary, setSummary] = useState<WalletSummaryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'history'>('overview');
  const activeRole = useSelector(selectActiveRole)?.toLowerCase();
  const isMembershipOrOrg = activeRole === 'membership' || activeRole === 'organization';
  const [activeOverviewTab, setActiveOverviewTab] = useState<'balance-summary-basic' | 'balance-summary' | 'linked-packages'>(isMembershipOrOrg ? 'balance-summary' : 'balance-summary-basic');
  const [defaultSourceWalletId, setDefaultSourceWalletId] = useState<number | undefined>(undefined);
  const [isTransferOpen, setIsTransferOpen] = useState(false);
  const [topUpModalOpen, setTopUpModalOpen] = useState(false);
  const [bankTransferModalOpen, setBankTransferModalOpen] = useState(false);
  const [walletTransferModalOpen, setWalletTransferModalOpen] = useState(false);
  const [changePinModalOpen, setChangePinModalOpen] = useState(false);
  const [wallets, setWallets] = useState<WalletListItem[]>([]);
  const [linked_packages, setLinkedPackages] = useState<LinkedPackage[]>([]);

  // Transaction history state
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loadingTxns, setLoadingTxns] = useState(false);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const PAGE_SIZE = 10;

  const [txnFilters, setTxnFilters] = useState<TransactionFilters>(DEFAULT_TRANSACTION_FILTERS);

  const handleFilterChange = (next: TransactionFilters) => {
    setTxnFilters(next);
    setCurrentPage(1); // refetch from page 1 on any filter change
  };

  const { fetchAll: fetchAllTransactions } = useExportAllPages<Transaction>({
    fetchPage: async (pageNumber, pageSize) => {
      if (!bizCode || !walletId) {
        return { rows: [], totalPages: 1 };
      }
      const id = Number.parseInt(walletId, 10);
      const res = await sharedApis.getWalletTransactions({
        businessCode: bizCode,
        id,
        pageNumber,
        pageSize,
        type: txnFilters.type,
        dateFrom: txnFilters.dateFrom || undefined,
        dateTo: txnFilters.dateTo || undefined,
        search: txnFilters.search || undefined,
      });

      const list: WalletTransactionItem[] = res?.data ?? [];
      const rows: Transaction[] = list.map((tx) => ({
        id: tx.transactionId,
        type: tx.transactionType?.toLowerCase() === 'credit' ? 'Credit' : 'Debit',
        amount: `₦${(tx.amount || 0).toLocaleString('en-NG')}`,
        description: tx.description || 'Transaction',
        date: tx.timestamp ? moment(tx.timestamp).format('DD MMM YYYY, hh:mm A') : 'N/A',
        balanceAfter: `₦${(tx.balanceAfter || 0).toLocaleString('en-NG')}`,
      }));

      return {
        rows,
        totalPages: res?.totalPages && res.totalPages > 0 ? res.totalPages : 1,
      };
    },
  });

  const handleTransactionExport = async (
    _filters: TransactionFilters,
    format: TransactionExportFormat,
  ) => {
    const allRows = await fetchAllTransactions();
    if (allRows.length === 0) {
      toast.error('No transactions to export.');
      return;
    }

    const formatNgnForExport = (raw: string | number): string => {
      const num = typeof raw === 'number' ? raw : Number(String(raw).replace(/[^\d.-]/g, ''));
      return `NGN ${num.toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    };


    const headers = ['Date', 'Description', 'Type', 'Amount', 'Balance After'];
    const rows = allRows.map((t) => [
      t.date,
      t.description,
      t.type,
      formatNgnForExport(t.amount),
      formatNgnForExport(t.balanceAfter),
    ]);

    if (format === 'pdf') {
      exportTableToPdf({
        title: 'Wallet Transactions',
        headers,
        rows,
        fileName: 'wallet_transactions',
      });
      toast.success('PDF export downloaded.');
      return;
    }

    exportRowsToCsv({ headers, rows, fileName: 'wallet_transactions' });
    toast.success('CSV export downloaded.');
  };

  const bizCode = businessCode ?? (import.meta.env.VITE_BSCD as string | undefined) ?? '';

  const fetchWallets = useCallback(async () => {
    if (!bizCode) return;
    try {
      const body = (await agentManagementApis.agentWallets({
        businessCode: bizCode,
      }));
      const raw = body.data;
      const list = Array.isArray(raw) ? raw : [];
      setWallets(list);
    } catch (error) {
      console.error('Error fetching wallets:', error);
      toast.error('Failed to load wallets');
      setWallets([]);
    }
  }, [bizCode]);

  useEffect(() => {
    setLoading(true);
    void Promise.all([fetchWallets()]).finally(() => setLoading(false));
  }, [fetchWallets]);

  const loadPage = useCallback(async () => {
    if (!bizCode) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const body = await sharedApis.getUserWallets({
        businessCode: bizCode,
        userId: user?.id ?? '',
      });

      const raw = body.data;
      const wallets = Array.isArray(raw) ? raw : [];
      const id = walletId ? Number.parseInt(walletId, 10) : NaN;
      const found = wallets.find((wItem) => wItem.id === id) ?? null;
      setWallet(found);

      // TODO: Switch to direct ID query when individual wallet fetch is supported by backend
      /*
      const id = walletId ? parseInt(walletId, 10) : undefined;
      const body = await sharedApis.getUserWallets({
        businessCode: bizCode,
        userId: user?.id ?? '',
        ...(id !== undefined ? { id } : {}),
      });
      const raw = body.data;
      const wallets = Array.isArray(raw) ? raw : [];
      const found = wallets.length > 0 ? wallets[0] : null;
      setWallet(found);
      */

      if (user?.id) {
        try {
          const sumRes = await agentManagementApis.agentWalletSummary({
            businessCode: bizCode,
            organizationCode,
            userId: user.id,
          });
          const data =
            (sumRes as { data?: WalletSummaryResponse }).data ?? sumRes;
          if (data && typeof data === 'object') {
            setSummary(data as WalletSummaryResponse);
          } else {
            setSummary(null);
          }
        } catch {
          setSummary(null);
        }
      } else {
        setSummary(null);
      }

      if (found?.id) {
        try {
          const packagesRes = await sharedApis.getWalletLinkedPackages({
            businessCode: bizCode,
            userId: user?.id ?? undefined,
            id: found.id,
          });
          const packageList = packagesRes?.data ?? [];
          setLinkedPackages(
            packageList.map((item) => ({
              id: item.packageId,
              packageName: item.packageName,
              activeLoans: item.activeLoans,
              outstandingPortfolio: item.outstandingPortfolio,
            }))
          );
        } catch (error) {
          console.error('Error fetching linked packages:', error);
          setLinkedPackages([]);
        }
      }
    } catch (error) {
      console.error('Error fetching wallet:', error);
      toast.error('Failed to load wallet');
      setWallet(null);
      setSummary(null);
    } finally {
      setLoading(false);
    }
  }, [bizCode, walletId, user?.id, organizationCode]);

  useEffect(() => {
    void loadPage();
  }, [loadPage]);

  const fetchTransactions = useCallback(async (page: number = 1, filters: TransactionFilters = txnFilters) => {
    if (!bizCode || !walletId) return;
    setLoadingTxns(true);
    try {
      const id = Number.parseInt(walletId, 10);
      const res = await sharedApis.getWalletTransactions({
        businessCode: bizCode,
        id,
        pageNumber: page,
        pageSize: PAGE_SIZE,
        type: filters.type,
        dateFrom: filters.dateFrom || undefined,
        dateTo: filters.dateTo || undefined,
        search: filters.search || undefined,
      });

      const list: WalletTransactionItem[] = res?.data ?? [];
      setTotalPages(res?.totalPages && res.totalPages > 0 ? res.totalPages : 1);

      const formatted: Transaction[] = list.map((tx) => ({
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
  }, [bizCode, walletId, txnFilters]);

  const refreshWalletData = useCallback(async () => {
    await Promise.all([
      fetchWallets(),
      loadPage(),
      activeTab === 'history' ? fetchTransactions(currentPage, txnFilters) : Promise.resolve(),
    ]);
  }, [fetchWallets, loadPage, activeTab, currentPage, txnFilters, fetchTransactions]);

  useEffect(() => {
    if (activeTab === 'history') {
      void fetchTransactions(currentPage, txnFilters);
    }
  }, [activeTab, currentPage, fetchTransactions, txnFilters]);

  const handlePageChange = (newPage: number) => {
    setCurrentPage(newPage);
  };

  const copyToClipboard = (text: string, label: string): void => {
    navigator.clipboard.writeText(text).then(
      () => toast.success(`${label} copied`),
      () => toast.error('Failed to copy')
    );
  };

  if (loading) {
    return (
      <div className="flex w-full items-center justify-center p-4 py-16 lg:p-6">
        <div className="h-10 w-10 animate-spin rounded-full border-b-2 border-t-2 border-[#059669]" />
      </div>
    );
  }

  if (!wallet) {
    return (
      <div className="w-full p-4 lg:p-6">
        <p className="text-[#686868]">Wallet not found.</p>
        <Link
          to=".."
          relative="path"
          className="mt-2 inline-block text-[14px] font-medium text-[#059669]"
        >
          Back to Wallet
        </Link>
      </div>
    );
  }

  const walletName = walletDisplayName(wallet);
  const availableBalanceAmount =
    (summary?.availableBalance ?? Number(wallet.walletBalance)) || 0;
  const reservedAmount = summary?.reservedForObligations ?? 0;
  const transferAmount = summary?.availableForTransfer ?? 0;

  const secondaryBtnClass =
    'inline-flex items-center justify-center gap-2 rounded-[12px] border border-[#e4e4e6] bg-white px-4 py-3 text-[13px] font-medium text-[#1e1e1e] shadow-[0px_1px_2px_0px_rgba(16,24,40,0.05)] hover:bg-[#fafafa] transition-colors';

  return (
    <div className="w-full min-h-full lg:min-h-[calc(100vh-100px)] bg-[#fcfcfc] flex flex-col">
      <nav className="flex items-center gap-2 text-[13px] p-4 bg-white border-b border-[#e4e4e6]">
        <Link to=".." relative="path" className="text-[#686868] hover:text-[#059669]">
          Wallet
        </Link>
        <ChevronRight className="h-4 w-4 shrink-0 text-[#686868]" aria-hidden />
        <span className="font-medium text-[#059669]">{walletName}</span>
      </nav>

      <div className="overflow-hidden xrounded-[16px] xborder border-[#e4e4e6] bg-white">
        <div className="flex border-b border-[#e4e4e6] px-4">
          {(['overview', 'history'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`border-b-2 px-4 py-3 text-[13px] font-medium transition-colors ${activeTab === tab
                ? 'border-[#059669] text-[#059669]'
                : 'border-transparent text-[#686868] hover:text-[#1e1e1e]'
                }`}
            >
              {tab === 'overview' ? 'Overview' : 'Transaction History'}
            </button>
          ))}
        </div>

        <div className="p-4 lg:p-6 bg-[#fcfcfc]">
          {activeTab === 'overview' && (
            <div className="flex flex-col gap-6">
              {/* Top card: provider, number, status + actions */}
              <div className="rounded-[12px] border border-[#e4e4e6] bg-white shadow-[0px_1px_2px_0px_rgba(255,255,255,0.05)] p-5 lg:p-6">
                <div className="flex flex-col gap-10">
                  <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
                    <div className="flex flex-col gap-6 lg:gap-10">
                      <div className="flex items-start gap-3">
                        <div
                          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#EFEFF3] text-[#686868]"
                          aria-hidden
                        >
                          <WalletStackIcon className="h-6 w-6" />
                        </div>
                        <div>
                          <p className="text-[13px] text-[#686868]">Service provider</p>
                          <p className="mt-0.5 text-[18px] font-semibold leading-tight text-[#1e1e1e]">
                            {walletName}
                          </p>
                        </div>
                      </div>
                      <div className="flex gap-10">
                        <div>
                          <p className="text-[13px] text-[#686868]">Wallet Number</p>
                          <div className="mt-1 flex items-center gap-2">
                            <span className="font-mono text-[15px] font-semibold text-[#1e1e1e]">
                              {wallet.walletNumber || 'N/A'}
                            </span>
                            <button
                              type="button"
                              onClick={() => copyToClipboard(wallet.walletNumber, 'Wallet number')}
                              className="rounded-md p-1.5 text-[#686868] transition-colors hover:bg-[#f1f1f3] hover:text-[#059669]"
                              aria-label="Copy wallet number"
                            >
                              <Copy className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                        <div>
                          <p className="text-[13px] text-[#686868]">Status</p>
                          <div className="mt-2">
                            <span
                              className={`inline-flex items-center rounded-full px-3 py-1 text-[13px] font-medium ${wallet.isActive
                                ? 'bg-[#E8F6ED] text-[#16A34A]'
                                : 'bg-[#f1f1f3] text-[#686868]'
                                }`}
                            >
                              {wallet.isActive ? 'Active' : 'Inactive'}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 lg:justify-end text-[#686868]">
                      {/* Change PIN Button (White Button) */}
                      <button
                        type="button"
                        className={secondaryBtnClass}
                        onClick={() => {
                          setChangePinModalOpen(true)
                          setDefaultSourceWalletId(wallet.id)}
                        }
                      >
                        <LockIcon className="h-4 w-4 shrink-0 text-[#686868]" />
                        <span className='text-[#686868]'>Change PIN</span>
                      </button>

                      {/* Transfer Dropdown (White Button) */}
                      <div className="relative inline-block text-left">
                        <button
                          type="button"
                          className={secondaryBtnClass}
                          onClick={() => setIsTransferOpen((prev) => !prev)}
                        >
                          <ArrowDataTransferHorizontalIcon className="h-4 w-4 shrink-0 text-[#686868]" />
                          <span className='text-[#686868]'>Transfer</span>
                          <ChevronDownIcon className="h-4 w-4 shrink-0 text-[#686868]" />
                        </button>

                        {isTransferOpen && (
                          <div className="absolute right-0 z-10 mt-2 w-56 origin-top-right rounded-xl bg-white p-1 shadow-[0px_0px_0px_1px_#E5E5E5,0px_1px_2px_0px_rgba(229,229,229,0.58)] focus:outline-none">
                            <button
                              type="button"
                              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50"
                              onClick={() => {
                                setIsTransferOpen(false);
                                setWalletTransferModalOpen(true);
                                setDefaultSourceWalletId(wallet.id);
                              }}
                            >
                              <ArrowDataTransferHorizontalIcon className="h-4 w-4 shrink-0 text-[#686868]" />
                              Transfer to Another Wallet
                            </button>
                            <button
                              type="button"
                              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50"
                              onClick={() => {
                                setIsTransferOpen(false);
                                setBankTransferModalOpen(true);
                                setDefaultSourceWalletId(wallet.id);
                              }}
                            >
                              <MoneySend01Icon className="h-4 w-4 shrink-0 text-[#686868]" />
                              Transfer to Bank
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Top Up Button (Green Button) */}
                      <button
                        type="button"
                        onClick={() => {
                          setTopUpModalOpen(true);
                          setDefaultSourceWalletId(wallet.id);
                        }}
                        className="inline-flex items-center gap-2 rounded-[12px] bg-[#059669] px-4 py-3 text-[13px] font-medium text-white shadow-[0px_0px_0px_1px_#10D194,0px_1px_2px_0px_rgba(12,156,111,0.48)] transition-colors hover:bg-[#047857]"
                      >
                        <BanknotePlusIcon color="white" className="h-4 w-4 shrink-0" />
                        Top Up
                      </button>
                    </div>
                  </div>

                </div>
              </div>


              {/* overview section tabs | availble for memership role */}
              {(activeRole === 'membership' || activeRole === 'organization') && (
                <div className="flex border-b border-[#e4e4e6] px-4 -mx-6 bg-white">
                  {(['balance-summary', 'linked-packages'] as const).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setActiveOverviewTab(tab)}
                      className={`border-b-2 px-4 py-3 text-[13px] font-medium transition-colors ${activeOverviewTab === tab
                        ? 'border-[#059669] text-[#059669]'
                        : 'border-transparent text-[#686868] hover:text-[#1e1e1e]'
                        }`}
                    >
                      {tab === 'balance-summary' ? 'Balance Summary' : 'Linked Packages'}
                    </button>
                  ))}
                </div>)}

              {/* Balance section tab */}
              {activeOverviewTab === 'balance-summary-basic' && (<div className="overflow-hidden rounded-[12px] border border-[#e4e4e6] bg-white shadow-[0px_1px_2px_0px_rgba(255,255,255,0.05)]">
                <div className="border-b border-[#e4e4e6] bg-[#fafafa] px-4 py-3 lg:px-5">
                  <p className="text-[13px] font-medium text-[#686868]">Balance Section</p>
                </div>
                <div className="grid grid-cols-1 gap-8 p-5 md:grid-cols-3 md:gap-6 lg:p-6">
                  <div>
                    <p className="text-[13px] text-[#686868]">Available Balance</p>
                    <p className="mt-2 text-[18px] font-semibold text-[#1e1e1e]">
                      {formatNgnDetailed(availableBalanceAmount)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[13px] text-[#686868]">Reserved for Input Obligations</p>
                    <p className="mt-2 text-[18px] font-semibold text-[#1e1e1e]">
                      {formatNgnDetailed(reservedAmount)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[13px] text-[#686868]">Available for Transfer</p>
                    <p className="mt-2 text-[18px] font-semibold text-[#1e1e1e]">
                      {formatNgnDetailed(transferAmount)}
                    </p>
                  </div>
                </div>
              </div>)}

              {activeOverviewTab === 'balance-summary' && (<div className="overflow-hidden rounded-[12px] border border-[#e4e4e6] bg-white shadow-[0px_1px_2px_0px_rgba(255,255,255,0.05)]">
                <div className="border-b border-[#e4e4e6] bg-[#fafafa] px-4 py-3 lg:px-5">
                  <p className="text-[13px] font-medium text-[#686868]">Balance Section</p>
                </div>
                <div className="grid grid-cols-1 gap-8 p-5 md:grid-cols-4 md:gap-6 lg:p-6">
                  <div>
                    <p className="text-[13px] text-[#686868]">Available Balance</p>
                    <p className="mt-2 text-[18px] font-semibold text-[#1e1e1e]">
                      {formatNgnDetailed(availableBalanceAmount)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[13px] text-[#686868]">Pending Settlement</p>
                    <p className="mt-2 text-[18px] font-semibold text-[#1e1e1e]">
                      {formatNgnDetailed(reservedAmount)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[13px] text-[#686868]">Total Inflow (All Time)</p>
                    <p className="mt-2 text-[18px] font-semibold text-[#1e1e1e]">
                      {formatNgnDetailed(transferAmount)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[13px] text-[#686868]">Total Outflow (All Time)</p>
                    <p className="mt-2 text-[18px] font-semibold text-[#1e1e1e]">
                      {formatNgnDetailed(transferAmount)}
                    </p>
                  </div>
                </div>
              </div>)}

              {/* Linked Packages tab  */}
              {activeOverviewTab === 'linked-packages' && (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-[13px] border-separate border-spacing-0">
                    <thead className="text-[#686868] bg-[#FAFAFA]">
                      <tr>
                        <th className="py-3 pl-4 pr-4 border-y border-l border-[#E4E4E6] rounded-l-xl">S/n</th>
                        <th className="py-3 pr-4 border-y border-[#E4E4E6]">Package Name</th>
                        <th className="py-3 pr-4 border-y border-[#E4E4E6]">Active Loans</th>
                        <th className="py-3 pr-4 border-y border-r border-[#E4E4E6] rounded-r-xl">Outstanding Portfolio</th>
                      </tr>
                    </thead>
                    <tbody>
                      {linked_packages.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="py-8 text-center text-[#686868]">
                            No linked packages found.
                          </td>
                        </tr>
                      ) : (
                        linked_packages.map((item, idx) => (
                          <tr key={item.id} className="border-b border-[#efeff3] hover:bg-[#fafafa]">
                            <td className="py-3 pl-4 pr-4 text-[#686868]">{idx + 1}</td>
                            <td className="py-3 pr-4 text-[#1e1e1e] font-medium">
                              {item.packageName}
                            </td>
                            <td className="py-3 pr-4 text-[#686868]">
                              {item.activeLoans}
                            </td>
                            <td className="py-3 pr-4 text-[#686868]">
                              ₦{item.outstandingPortfolio.toLocaleString('en-NG')}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {activeTab === 'history' && (
            <div className="overflow-x-auto">
              <WalletTransactionTable
                transactions={transactions}
                pageSize={PAGE_SIZE}
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={handlePageChange}
                isLoading={loadingTxns}
                paginationVariant="numbered"
                showFilters
                showExport
                filters={txnFilters}
                onFilterChange={handleFilterChange}
                onExport={handleTransactionExport}
              />
            </div>
          )}
        </div>
      </div>

      <TopUpWalletModal
        isOpen={topUpModalOpen}
        wallets={wallets}
        defaultWalletId={defaultSourceWalletId}
        onClose={() => setTopUpModalOpen(false)}
        onSuccess={() => {
          void refreshWalletData();
          setTopUpModalOpen(false);
        }} />

      <BankTransferModal
        isOpen={bankTransferModalOpen}
        wallets={wallets}
        defaultWalletId={defaultSourceWalletId}
        onClose={() => setBankTransferModalOpen(false)}
        onSuccess={() => {
          void refreshWalletData();
          setBankTransferModalOpen(false);
        }} />

      <WalletTransferModal
        isOpen={walletTransferModalOpen}
        wallets={wallets}
        defaultSourceWalletId={defaultSourceWalletId}
        onClose={() => setWalletTransferModalOpen(false)}
        onSuccess={() => {
          void refreshWalletData();
          setWalletTransferModalOpen(false);
        }} />

      <ChangeWalletPinModal
        isOpen={changePinModalOpen}
        onClose={() => setChangePinModalOpen(false)}
        walletId={defaultSourceWalletId ?? 0}
        onSuccess={() => {
          setChangePinModalOpen(false);
        }} />
    </div>
  );
};

export default WalletOverviewPage;