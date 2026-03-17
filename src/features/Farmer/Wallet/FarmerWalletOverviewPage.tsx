import { ChevronRight, Copy, CreditCard, Send, Wallet } from 'lucide-react';
import moment from 'moment';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useSelector } from 'react-redux';
import { Link, useParams } from 'react-router-dom';

import { farmerApis } from '@/services/farmer';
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

const FarmerWalletOverviewPage = () => {
  const { walletId } = useParams<{ walletId: string }>();
  const businessCode = useSelector(selectBusinessCode);
  const [wallet, setWallet] = useState<WalletItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'history'>('overview');

  const bizCode = businessCode ?? import.meta.env.VITE_BSCD ?? '';

  const fetchWallets = useCallback(async () => {
    if (!bizCode) return;
    try {
      const response = await farmerApis.farmerWallets({ businessCode: bizCode });
      const { data } = (response as { data?: { wallets?: WalletItem[] } });
      const list = data?.wallets ?? [];
      const wallets = Array.isArray(list) ? list : [];
      const id = walletId ? parseInt(walletId, 10) : NaN;
      const found = wallets.find((w) => w.id === id);
      setWallet(found ?? null);
    } catch (error) {
      console.error('Error fetching wallet:', error);
      toast.error('Failed to load wallet');
      setWallet(null);
    } finally {
      setLoading(false);
    }
  }, [bizCode, walletId]);

  useEffect(() => {
    void fetchWallets();
  }, [fetchWallets]);

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text).then(
      () => toast.success(`${label} copied`),
      () => toast.error('Failed to copy')
    );
  };

  const formatDate = (dateStr: string) => (dateStr ? moment(dateStr).format('DD MMM YYYY') : 'N/A');
  const walletName = wallet ? walletTypeDisplayName(wallet.walletType) : 'Wallet';

  if (loading) {
    return (
      <div className="w-full p-4 lg:p-6 flex items-center justify-center py-16">
        <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-[#059669]" />
      </div>
    );
  }

  if (!wallet) {
    return (
      <div className="w-full p-4 lg:p-6">
        <p className="text-[#686868]">Wallet not found.</p>
        <Link to="/farmer/wallet" className="text-[#059669] text-[14px] font-medium mt-2 inline-block">
          Back to Wallet
        </Link>
      </div>
    );
  }

  return (
    <div className="w-full p-4 lg:p-6">
      <nav className="flex items-center gap-2 text-[13px] text-[#686868] mb-6">
        <Link to="/farmer/wallet" className="hover:text-[#059669]">Wallet</Link>
        <ChevronRight className="w-4 h-4" />
        <span className="text-[#1e1e1e] font-medium">{walletName}</span>
      </nav>

      <div className="bg-white border border-[#e4e4e6] rounded-[16px] overflow-hidden">
        <div className="flex border-b border-[#e4e4e6]">
          {(['overview', 'history'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-3 text-[13px] font-medium border-b-2 transition-colors ${activeTab === tab
                ? 'border-[#059669] text-[#059669]'
                : 'border-transparent text-[#686868] hover:text-[#1e1e1e]'
                }`}
            >
              {tab === 'overview' ? 'Overview' : 'Transaction History'}
            </button>
          ))}
        </div>

        <div className="p-4">
          {activeTab === 'overview' && (
            <>
              <div className="flex flex-wrap items-center gap-2 mb-4">
                <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#E8F6ED] text-[#16A34A] text-[13px] font-medium">
                  Active
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                <div className="p-4 border border-[#e4e4e6] rounded-[12px]">
                  <p className="text-[#686868] text-[13px] mb-1">Service provider</p>
                  <p className="text-[#1e1e1e] font-medium">{walletName}</p>
                </div>
                <div className="p-4 border border-[#e4e4e6] rounded-[12px] flex items-center justify-between">
                  <div>
                    <p className="text-[#686868] text-[13px] mb-1">Wallet Number</p>
                    <p className="text-[#1e1e1e] font-medium font-mono">{wallet.walletAddress || 'N/A'}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(wallet.walletAddress, 'Wallet number')}
                    className="p-2 text-[#686868] hover:text-[#059669]"
                    aria-label="Copy wallet number"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="p-4 border border-[#e4e4e6] rounded-[12px] mb-4">
                <p className="text-[#686868] text-[13px] mb-2">Available Balance</p>
                <p className="text-[#1e1e1e] text-[20px] font-semibold">
                  ₦{(Number(wallet.walletBalance) || 0).toLocaleString('en-NG')}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className="flex items-center gap-2 px-4 py-3 border border-[#e4e4e6] rounded-[12px] text-[#686868] text-[13px] font-medium hover:bg-[#f1f1f3]"
                >
                  <Send className="w-4 h-4" />
                  Transfer to Another Wallet
                </button>
                <button
                  type="button"
                  className="flex items-center gap-2 px-4 py-3 border border-[#e4e4e6] rounded-[12px] text-[#686868] text-[13px] font-medium hover:bg-[#f1f1f3]"
                >
                  <CreditCard className="w-4 h-4" />
                  Transfer to Bank
                </button>
                <button
                  type="button"
                  className="flex items-center gap-2 px-4 py-3 border border-[#e4e4e6] rounded-[12px] text-[#686868] text-[13px] font-medium hover:bg-[#f1f1f3]"
                >
                  <Wallet className="w-4 h-4" />
                  Top Up
                </button>
              </div>
            </>
          )}

          {activeTab === 'history' && (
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
                      No transactions yet. Transaction history will appear when the backend endpoint is provided.
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default FarmerWalletOverviewPage;
