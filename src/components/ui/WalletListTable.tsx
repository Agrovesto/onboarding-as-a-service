import React from 'react';
import { Eye } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import moment from 'moment';

import DataTable, { DataTableColumn } from '@/components/ui/DataTable';
import { Banknote_Plus_Icon } from '@/components/iconSvgs';
import { Total_Wallet_Balance_Icon } from '@/assets/images';
import type { WalletListItem } from '@/services/shared/type';
import { getWalletProviderIconSrc, walletDisplayName, formatWalletBalance } from '@/utils/wallets';

export interface WalletListTableProps {
  wallets: WalletListItem[];
  isLoading?: boolean;
  onTopUpClick?: (walletId: number) => void;
  /**
   * Builds the route for the "View Details" button. Defaults to the agent
   * wallet details route. Pass a different builder for other contexts,
   * e.g. `(id) => \`/farmer/wallet/\${id}\``.
   */
  getViewDetailsPath?: (walletId: number) => string;
  className?: string;
  variant?: 'basic' | 'extended';
}

export const WalletListTable: React.FC<WalletListTableProps> = ({
  wallets,
  isLoading = false,
  onTopUpClick,
  getViewDetailsPath = (walletId) => `/agent/wallet/${walletId}`,
  className = '',
  variant = 'basic',
}) => {
  const navigate = useNavigate();

  const formatDate = (dateStr: string) => {
    if (!dateStr) return 'N/A';
    return moment(dateStr).format('DD MMM YYYY');
  };

  const columns: DataTableColumn<WalletListItem>[] = [
    {
      key: 'walletName',
      header: 'Wallet Name',
      render: (w) => {
        const walletType = walletDisplayName(w);
        const iconSrc = getWalletProviderIconSrc(walletType || '');

        return (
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
            <span className="font-medium text-[#1e1e1e]">{walletDisplayName(w)}</span>
          </div>
        );
      },
    },
    {
      key: 'balance',
      header: 'Current Balance',
      accessor: (w) => formatWalletBalance(w),
    },
    // Conditionally include extended columns
    ...(variant === 'extended'
      ? [
          {
            key: 'linkedPackages',
            header: 'Linked Packages',
            accessor: (w: WalletListItem) => w.NoOfLlinkedPackages ?? 0,
          },
          {
            key: 'status',
            header: 'Status',
            render: (w: WalletListItem) => {
              const isActive = (w as any).isActive ?? true;

              return (
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[12px] font-medium ${
                    isActive
                      ? 'bg-[#E6F4EA] text-[#059669]'
                      : 'bg-[#F1F1F3] text-[#686868]'
                  }`}
                >
                  {/* <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isActive ? 'bg-[#059669]' : 'bg-[#686868]'
                    }`}
                  /> */}
                  {isActive ? 'Active' : 'Inactive'}
                </span>
              );
            },
          },
          {
            key: 'default',
            header: 'Default',
            // need clarification: will this reflect the default wallet across different wallet types?
            accessor: (w: WalletListItem) => (w.contexts?.[0]?.isDefault ? 'Yes' : '-'),
          },
        ]
      : [
          {
            key: 'status',
            header: 'Status',
            render: (w: WalletListItem) => {
              const isActive = (w as any).isActive ?? true;

              return (
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[12px] font-medium ${
                    isActive
                      ? 'bg-[#E6F4EA] text-[#059669]'
                      : 'bg-[#F1F1F3] text-[#686868]'
                  }`}
                >
                  {/* <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isActive ? 'bg-[#059669]' : 'bg-[#686868]'
                    }`}
                  /> */}
                  {isActive ? 'Active' : 'Inactive'}
                </span>
              );
            },
          },
      ]),
    {
      key: 'dateAdded',
      header: 'Date Added',
      accessor: (w) => (w.createdAt ? formatDate(w.createdAt) : 'N/A'),
    },
    {
      key: 'actions',
      header: 'Action',
      render: (w) => (
        <div className="flex items-center gap-2">
          {variant === 'basic' && onTopUpClick && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onTopUpClick(w.id);
              }}
              className="flex items-center gap-1 px-3 py-2 border border-[#e4e4e6] rounded-[12px] text-[#686868] text-[13px] hover:bg-[#f1f1f3]"
            >
              <Banknote_Plus_Icon className="w-4 h-4" />
              Top Up
            </button>
          )}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              navigate(getViewDetailsPath(w.id));
            }}
            className="flex items-center gap-1 px-3 py-2 border border-[#e4e4e6] rounded-[12px] text-[#686868] text-[13px] hover:bg-[#f1f1f3]"
          >
            <Eye className="w-4 h-4" />
            {variant === 'basic' ? 'View Details' : 'View'}
          </button>
        </div>
      ),
    },
  ];

  return (
    <DataTable<WalletListItem>
      columns={columns}
      data={wallets}
      rowKey={(w) => w.id}
      isLoading={isLoading}
      showSerialNumber
      emptyMessage="No wallets yet. Create a wallet to get started."
      className={className}
    />
  );
};

export default WalletListTable;