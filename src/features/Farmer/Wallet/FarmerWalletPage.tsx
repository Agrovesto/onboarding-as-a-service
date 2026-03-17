/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable no-nested-ternary */
import { Calendar, Eye, FileText, Plus, Wallet } from 'lucide-react';
import moment from 'moment';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';

import CreateWalletModal from './CreateWalletModal';

import StatCard from '@/components/dashboard/StatCard';
import { farmerApis } from '@/services/farmer';
import type { FarmerWalletSummaryResponse } from '@/services/farmer/type';
import { selectUser, selectOrganizations } from '@/states/slices/authReducer';
import { selectBusinessCode } from '@/states/slices/businessReducer';



interface WalletItem {
  id: number;
  userId: string;
  walletType: string;
  walletAddress: string;
  walletBalance: number;
  createdAt: string;
}

function walletTypeDisplayName(walletType: string): string {
  const map: Record<string, string> = {
    MTN_MOMO: 'MTN MoMo',
    PAGA: 'Paga',
    OPAY: 'Opay',
    PALMPAY: 'Palmpay',
    ETRANZACT: 'Etranzact',
    FLUTTERWAVE: 'Flutterwave Wallet',
  };
  return map[walletType.toUpperCase() ?? ''] ?? walletType ?? 'Wallet';
}

const FarmerWalletPage = () => {
  const navigate = useNavigate();
  const businessCode = useSelector(selectBusinessCode);
  const user = useSelector(selectUser);
  const organizations = useSelector(selectOrganizations);
  const [wallets, setWallets] = useState<WalletItem[]>([]);
  const [summary, setSummary] = useState<FarmerWalletSummaryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'wallets' | 'obligations' | 'history'>('wallets');
  const [createModalOpen, setCreateModalOpen] = useState(false);

  const bizCode = businessCode ?? import.meta.env.VITE_BSCD ?? '';
  const env = import.meta.env.VITE_ENV ?? '';
  const organizationCode = organizations[0]?.organizationCode ?? '';

  const fetchWallets = useCallback(async () => {
    if (!bizCode) return;
    try {
      const response = await farmerApis.farmerWallets({ businessCode: bizCode });
      const { data } = (response as { data?: { wallets?: WalletItem[] } });
      const list = data?.wallets ?? [];
      setWallets(Array.isArray(list) ? list : []);
    } catch (error) {
      console.error('Error fetching wallets:', error);
      toast.error('Failed to load wallets');
      setWallets([]);
    }
  }, [bizCode]);

  const fetchSummary = useCallback(async () => {
    if (!bizCode || !user?.id) return;
    try {
      const response = await farmerApis.farmerWalletSummary({
        businessCode: bizCode,
        organizationCode,
        userId: user.id,
        env,
      });
      const data = (response as { data?: FarmerWalletSummaryResponse }).data ?? response;
      if (data && typeof data === 'object') setSummary(data as FarmerWalletSummaryResponse);
    } catch {
      setSummary(null);
    }
  }, [bizCode, user?.id, organizationCode, env]);

  useEffect(() => {
    setLoading(true);
    void Promise.all([fetchWallets(), fetchSummary()]).finally(() => setLoading(false));
  }, [fetchWallets, fetchSummary]);

  const totalBalance =
    summary?.totalBalance ??
    wallets.reduce((sum, w) => sum + (Number(w.walletBalance) || 0), 0);
  const outstandingDebt = summary?.outstandingInputDebt ?? 0;
  const nextRepayment = summary?.nextRepaymentDue ?? 0;

  const formatDate = (dateStr: string) => {
    if (!dateStr) return 'N/A';
    return moment(dateStr).format('DD MMM YYYY');
  };

  return (
    <div className="w-full p-4 lg:p-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-[#1e1e1e] text-[20px] font-semibold">Wallet</h1>
          <p className="text-[#686868] text-[13px] mt-1">
            Manage your balances, pay for inputs, and transfer funds securely.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="flex items-center gap-2 px-4 py-3 border border-[#e4e4e6] rounded-[16px] text-[#686868] text-[14px] font-medium hover:bg-[#f1f1f3] transition-colors"
          >
            <Wallet className="w-4 h-4" />
            Top Up Wallet
          </button>
          <button
            type="button"
            onClick={() => setCreateModalOpen(true)}
            className="flex items-center gap-2 bg-[#059669] text-white rounded-[16px] px-4 py-3 text-[14px] font-medium hover:bg-[#047857] transition-colors"
          >
            <Plus className="w-4 h-4" />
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
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
            <StatCard
              title="Total Wallet Balance"
              value={`₦${totalBalance.toLocaleString('en-NG')}`}
              icon={<Wallet className="w-4 h-4 text-[#686868]" />}
              footer={<span className="text-[#686868] text-[13px]">Across all wallets</span>}
            />
            <StatCard
              title="Outstanding Input Debt"
              value={`₦${outstandingDebt.toLocaleString('en-NG')}`}
              icon={<FileText className="w-4 h-4 text-[#686868]" />}
              footer={<span className="text-[#686868] text-[13px]">Outstanding balance from packages</span>}
            />
            <StatCard
              title="Next Repayment Due"
              value={`₦${nextRepayment.toLocaleString('en-NG')}`}
              icon={<Calendar className="w-4 h-4 text-[#686868]" />}
              footer={<span className="text-[#686868] text-[13px]">Scheduled automatic deduction</span>}
            />
          </div>

          <div className="bg-white border border-[#e4e4e6] rounded-[16px] overflow-hidden">
            <div className="flex border-b border-[#e4e4e6]">
              {(['wallets', 'obligations', 'history'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveTab(tab)}
                  className={`px-4 py-3 text-[13px] font-medium border-b-2 transition-colors ${activeTab === tab
                    ? 'border-[#059669] text-[#059669]'
                    : 'border-transparent text-[#686868] hover:text-[#1e1e1e]'
                    }`}
                >
                  {tab === 'wallets' ? 'Wallets' : tab === 'obligations' ? 'Input Obligations' : 'Transaction History'}
                </button>
              ))}
            </div>

            <div className="p-4">
              {activeTab === 'wallets' && (
                <>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-[13px]">
                      <thead>
                        <tr className="border-b border-[#e4e4e6] text-[#686868]">
                          <th className="py-3 pr-4">S/n</th>
                          <th className="py-3 pr-4">Wallet Name</th>
                          <th className="py-3 pr-4">Current Balance</th>
                          <th className="py-3 pr-4">Date Added</th>
                          <th className="py-3">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {wallets.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="py-8 text-center text-[#686868]">
                              No wallets yet. Create a wallet to get started.
                            </td>
                          </tr>
                        ) : (
                          wallets.map((w, idx) => (
                            <tr key={w.id} className="border-b border-[#efeff3] hover:bg-[#fafafa]">
                              <td className="py-3 pr-4 text-[#686868]">{idx + 1}</td>
                              <td className="py-3 pr-4 text-[#1e1e1e] font-medium">
                                {walletTypeDisplayName(w.walletType)}
                              </td>
                              <td className="py-3 pr-4 text-[#1e1e1e]">
                                ₦{(Number(w.walletBalance) || 0).toLocaleString('en-NG')}
                              </td>
                              <td className="py-3 pr-4 text-[#686868]">{formatDate(w.createdAt)}</td>
                              <td className="py-3 flex items-center gap-2">
                                <button
                                  type="button"
                                  className="px-3 py-2 border border-[#e4e4e6] rounded-[12px] text-[#686868] text-[13px] hover:bg-[#f1f1f3]"
                                >
                                  Top Up
                                </button>
                                <button
                                  type="button"
                                  onClick={() => navigate(`/farmer/wallet/${w.id}`)}
                                  className="flex items-center gap-1 px-3 py-2 border border-[#e4e4e6] rounded-[12px] text-[#686868] text-[13px] hover:bg-[#f1f1f3]"
                                >
                                  <Eye className="w-4 h-4" />
                                  View Details
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </>
              )}

              {activeTab === 'obligations' && (
                <div>
                  <p className="text-[#686868] text-[13px] mb-4">
                    Breakdown of inputs received and repayment progress.
                  </p>
                  <div className="py-8 text-center text-[#686868] text-[13px] border border-dashed border-[#e4e4e6] rounded-[12px]">
                    No input obligations data available. This section will show data when the backend endpoint is
                    provided.
                  </div>
                </div>
              )}

              {activeTab === 'history' && (
                <div>
                  <p className="text-[#686868] text-[13px] mb-4">
                    All wallet credits, deductions, and repayments.
                  </p>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-[13px]">
                      <thead>
                        <tr className="border-b border-[#e4e4e6] text-[#686868]">
                          <th className="py-3 pr-4">S/n</th>
                          <th className="py-3 pr-4">Date</th>
                          <th className="py-3 pr-4">Description</th>
                          <th className="py-3 pr-4">Type</th>
                          <th className="py-3 pr-4">Amount</th>
                          <th className="py-3">Balance After</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr>
                          <td colSpan={6} className="py-8 text-center text-[#686868]">
                            No transactions yet. Transaction history will appear here when the backend endpoint is
                            provided.
                          </td>
                        </tr>
                      </tbody>
                    </table>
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
    </div>
  );
};

export default FarmerWalletPage;
