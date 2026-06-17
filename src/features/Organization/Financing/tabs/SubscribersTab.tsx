import { Plus } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';

import AddSubscriberDrawer from '../components/AddSubscriberDrawer';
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
import TableExportMenu from '@/components/ui/TableExportMenu';
import { useAppSelector } from '@/hooks';
import {
  exportSubscribersForInputFinancing,
  getSubscribersForInputFinancing,
} from '@/services/organization/input-financing/inputfinancing.service';
import type { GetSubscribersForInputFinancingResponse } from '@/services/organization/input-financing/inputfinancing.service.types';
import { selectBusinessCode } from '@/states/slices/businessReducer';
import { downloadFileFromResponse } from '@/utils/downloadFileFromResponse';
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
  const navigate = useNavigate();
  const [activeStatusTab, setActiveStatusTab] = useState<SubscriberStatusTab>('pending-approval');
  const [subscribers, setSubscribers] = useState<SubscriberRow[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState<boolean>(false);
  const [isAddSubscriberOpen, setIsAddSubscriberOpen] = useState<boolean>(false);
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

    // PDF is generated client-side so column widths/orientation stay readable.
    if (format === ExportFormat.PDF) {
      if (subscribers.length === 0) {
        toast.error('No subscribers to export.');
        return;
      }
      setExporting(true);
      try {
        const { exportSubscribersToPdf } = await import('../utils/exportSubscribersToPdf');
        exportSubscribersToPdf(
          subscribers,
          SUBSCRIBER_STATUS_LABELS[activeStatusTab],
          `${activeStatusTab}_subscriptions`,
        );
        toast.success('Export downloaded.');
      } catch (exportError) {
        console.error('Failed to generate subscribers PDF', exportError);
        toast.error('Failed to export subscribers.');
      } finally {
        setExporting(false);
      }
      return;
    }

    setExporting(true);
    try {
      const response = await exportSubscribersForInputFinancing(
        { businessCode },
        SUBSCRIBER_STATUS_TO_VIEW_TYPE[activeStatusTab],
        format,
      );
      downloadFileFromResponse(response, `${activeStatusTab}_subscriptions.xlsx`);
      toast.success('Export downloaded.');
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
          <TableExportMenu<ExportFormat>
            options={EXPORT_FORMAT_OPTIONS}
            onExport={(format) => void handleExport(format)}
            exporting={exporting}
          />
          <button
            type="button"
            onClick={() => setIsAddSubscriberOpen(true)}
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
                      <TableRowActionMenu
                        tabType="subscribers"
                        onView={() => {
                          void navigate(
                            `/organization/input-financing/subscriber/${row.subscriptionId}?viewType=${SUBSCRIBER_STATUS_TO_VIEW_TYPE[activeStatusTab]}`,
                            {
                              state: {
                                subscriberName: row.subscriberName,
                                packageName: row.packageName,
                              },
                            },
                          );
                        }}
                      />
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

      <AddSubscriberDrawer
        isOpen={isAddSubscriberOpen}
        onClose={() => setIsAddSubscriberOpen(false)}
        businessCode={businessCode}
        onSuccess={() => void fetchSubscribers()}
      />
    </div>
  );
};

export default SubscribersTab;
