import { Menu, Transition } from '@headlessui/react';
import { ChevronDown, Plus } from 'lucide-react';
import { Fragment, useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';

import InputFinancingTabBar from '../components/InputFinancingTabBar';
import TableRowActionMenu from '../components/TableRowActionMenu';
import {
  SUBSCRIBER_STATUS_DESCRIPTIONS,
  type SubscriberStatusTab,
} from '../data/inputFinancingMockData';
import {
  EXPORT_FORMAT_OPTIONS,
  formatInputFinancingCurrency,
  formatInputFinancingDate,
  formatSubscriptionTypeLabel,
  getSubscriberStatusTone,
  SUBSCRIBER_STATUS_LABELS,
  SUBSCRIBER_STATUS_TO_VIEW_TYPE,
} from '../utils/inputFinancingHelpers';

import StatusBadge from '@/components/common/StatusBadge';
import TablePagination from '@/components/common/TablePagination';
import { Export_Icon } from '@/components/iconSvgs';
import { useAppSelector } from '@/hooks';
import {
  exportSubscribersForInputFinancing,
  getSubscribersForInputFinancing,
} from '@/services/organization/input-financing/inputfinancing.service';
import type { GetSubscribersForInputFinancingResponse } from '@/services/organization/input-financing/inputfinancing.service.types';
import { selectBusinessCode } from '@/states/slices/businessReducer';
import { ExportFormat } from '@/utils/functions/Enums';

type SubscriberRow = GetSubscribersForInputFinancingResponse['data'][number];

const SUBSCRIBER_STATUS_TABS: { id: SubscriberStatusTab; label: string }[] = [
  { id: 'pending-approval', label: 'Pending Approval' },
  { id: 'pending-commitment', label: 'Pending Commitment' },
  { id: 'active', label: 'Active' },
  { id: 'completed', label: 'Completed' },
  { id: 'defaulted', label: 'Defaulted' },
];

/**
 * Subscribers tab with status sub-tabs backed by the input financing subscribers API.
 */
const SubscribersTab: React.FC = () => {
  const businessCode = useAppSelector(selectBusinessCode);
  const [activeStatusTab, setActiveStatusTab] = useState<SubscriberStatusTab>('pending-approval');
  const [subscribers, setSubscribers] = useState<SubscriberRow[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState<boolean>(false);
  const [pageNumber, setPageNumber] = useState<number>(1);
  const pageSize = 10;

  const fetchSubscribers = useCallback(async (): Promise<void> => {
    if (!businessCode) return;
    setLoading(true);
    setError(null);
    try {
      const response = await getSubscribersForInputFinancing({
        businessCode,
        viewType: SUBSCRIBER_STATUS_TO_VIEW_TYPE[activeStatusTab],
      });
      if (!response.succeeded) {
        setError(response.message || 'Unable to load subscribers.');
        setSubscribers([]);
        return;
      }
      setSubscribers(Array.isArray(response.data) ? response.data : []);
    } catch (fetchError) {
      console.error('Failed to fetch input financing subscribers', fetchError);
      setError('Unable to load subscribers.');
      setSubscribers([]);
    } finally {
      setLoading(false);
    }
  }, [businessCode, activeStatusTab]);

  useEffect(() => {
    void fetchSubscribers();
  }, [fetchSubscribers]);

  useEffect(() => {
    setPageNumber(1);
  }, [activeStatusTab]);

  const totalPages = useMemo(
    () => Math.max(1, Math.ceil(subscribers.length / pageSize)),
    [subscribers.length],
  );

  const paginatedSubscribers = useMemo(
    () => subscribers.slice((pageNumber - 1) * pageSize, pageNumber * pageSize),
    [subscribers, pageNumber],
  );

  const handlePageChange = (nextPage: number): void => {
    if (nextPage < 1 || nextPage > totalPages) return;
    setPageNumber(nextPage);
  };

  const handleExport = async (format: ExportFormat): Promise<void> => {
    if (!businessCode || exporting) return;
    setExporting(true);
    try {
      const response = await exportSubscribersForInputFinancing(
        { businessCode },
        SUBSCRIBER_STATUS_TO_VIEW_TYPE[activeStatusTab],
        format,
      );
      if (!response.succeeded) {
        toast.error(response.message || 'Failed to export subscribers.');
        return;
      }
      toast.success(response.message || 'Export started.');
    } catch (exportError) {
      console.error('Failed to export input financing subscribers', exportError);
      toast.error('Failed to export subscribers.');
    } finally {
      setExporting(false);
    }
  };

  const statusLabel = SUBSCRIBER_STATUS_LABELS[activeStatusTab];
  const statusTone = getSubscriberStatusTone(activeStatusTab);

  return (
    <div className="bg-white">
      <div className="px-4 pt-4">
        <InputFinancingTabBar
          items={SUBSCRIBER_STATUS_TABS}
          activeTab={activeStatusTab}
          onTabChange={setActiveStatusTab}
          variant="secondary"
        />
      </div>

      <div className="flex flex-col gap-4 p-4 lg:flex-row lg:items-center lg:justify-between">
        <p className="text-[16px] font-medium text-[#686868]">
          {SUBSCRIBER_STATUS_DESCRIPTIONS[activeStatusTab]}
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <Menu as="div" className="relative inline-block text-left">
            <Menu.Button
              disabled={exporting}
              className="inline-flex items-center gap-2 rounded-[14px] border border-[#e4e4e6] bg-white px-4 py-2 text-[14px] text-[#686868] hover:bg-[#f9fafb] disabled:opacity-50"
            >
              <Export_Icon />
              {exporting ? 'Exporting...' : 'Export'}
              <ChevronDown className="h-4 w-4" />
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
              <Menu.Items className="absolute right-0 z-20 mt-2 w-36 origin-top-right rounded-[12px] border border-[#e8e8e8] bg-white p-1 shadow-lg focus:outline-none">
                {EXPORT_FORMAT_OPTIONS.map((option) => (
                  <Menu.Item key={option.format}>
                    {({ active }) => (
                      <button
                        type="button"
                        onClick={() => void handleExport(option.format)}
                        className={`flex w-full items-center rounded-[10px] px-3 py-2 text-left text-[13px] ${
                          active ? 'bg-[#f6f6f6] text-[#1e1e1e]' : 'text-[#686868]'
                        }`}
                      >
                        {option.label}
                      </button>
                    )}
                  </Menu.Item>
                ))}
              </Menu.Items>
            </Transition>
          </Menu>
          <button
            type="button"
            className="inline-flex items-center gap-2 rounded-[14px] border border-[#059669] bg-[#059669] px-4 py-2 text-[14px] text-white shadow-[0px_1px_2px_0px_rgba(12,156,111,0.48)] hover:bg-[#047857]"
          >
            <Plus className="h-4 w-4" />
            Add Subscribers
          </button>
        </div>
      </div>

      <div className="p-4 pt-0">
        <div className="overflow-x-auto rounded-[12px] border border-[#efeff3]">
          <table className="min-w-full">
            <thead className="bg-[#fafafa]">
              <tr>
                <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">S/n</th>
                <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">
                  Subscriber Name
                </th>
                <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">Type</th>
                <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">
                  Created By
                </th>
                <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">
                  Location
                </th>
                <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">
                  Package
                </th>
                <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">
                  Commitment
                </th>
                <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">EOP</th>
                <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">
                  Date submitted
                </th>
                <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">
                  Status
                </th>
                <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#efeff3]">
              {loading && (
                <tr>
                  <td className="p-6 text-center text-[13px] text-[#686868]" colSpan={11}>
                    Loading subscribers...
                  </td>
                </tr>
              )}
              {!loading && error && (
                <tr>
                  <td className="p-6 text-center text-[13px] text-[#D14343]" colSpan={11}>
                    {error}
                  </td>
                </tr>
              )}
              {!loading && !error && paginatedSubscribers.length === 0 && (
                <tr>
                  <td className="p-6 text-center text-[13px] text-[#686868]" colSpan={11}>
                    No subscribers found.
                  </td>
                </tr>
              )}
              {!loading &&
                !error &&
                paginatedSubscribers.map((row, index) => (
                  <tr
                    key={`${row.subscriptionId}-${row.subscriberUserId}`}
                    className="hover:bg-[#fafafa]"
                  >
                    <td className="px-4 py-3 text-[13px] text-[#686868]">
                      {(pageNumber - 1) * pageSize + index + 1}
                    </td>
                    <td className="max-w-[140px] truncate px-4 py-3 text-[13px] text-[#1e1e1e]">
                      {row.subscriberName}
                    </td>
                    <td className="px-4 py-3 text-[13px] text-[#686868]">
                      {formatSubscriptionTypeLabel(row.subscriptionType)}
                    </td>
                    <td className="max-w-[120px] truncate px-4 py-3 text-[13px] text-[#686868]">
                      {row.createdBy}
                    </td>
                    <td className="px-4 py-3 text-[13px] text-[#686868]">{row.location}</td>
                    <td className="max-w-[120px] truncate px-4 py-3 text-[13px] text-[#686868]">
                      {row.packageName}
                    </td>
                    <td className="px-4 py-3 text-[13px] text-[#686868]">
                      {formatInputFinancingCurrency(row.commitmentValue)}
                    </td>
                    <td className="max-w-[100px] truncate px-4 py-3 text-[13px] text-[#686868]">
                      {formatInputFinancingCurrency(row.totalFinancingValue)}
                    </td>
                    <td className="px-4 py-3 text-[13px] text-[#686868]">
                      {formatInputFinancingDate(row.subscribedOn)}
                    </td>
                    <td className="px-4 py-3 text-[13px]">
                      <StatusBadge label={statusLabel} tone={statusTone} />
                    </td>
                    <td className="px-4 py-3 text-[13px]">
                      <TableRowActionMenu />
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>

        <TablePagination
          pageNumber={pageNumber}
          totalPages={totalPages}
          onPageChange={handlePageChange}
        />
      </div>
    </div>
  );
};

export default SubscribersTab;
