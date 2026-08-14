import { Plus } from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';

import {
  getMembershipSubscriberTableColumns,
  type SubscriberTableColumnId,
} from '../config/membershipSubscriberTableConfig';
import {
  MEMBERSHIP_SUBSCRIBER_STATUS_DESCRIPTIONS,
  MEMBERSHIP_SUBSCRIBER_STATUS_TABS,
  type SubscriberStatusTab,
} from '../data/membershipSubscriberStatusTabs';

import StatusBadge from '@/components/common/StatusBadge';
import AppTable, { type AppTableColumn } from '@/components/ui/AppTable';
import TableExportMenu from '@/components/ui/TableExportMenu';
import AddSubscriberDrawer from '@/features/shared/InputFinancing/components/AddSubscriberDrawer';
import InitiateCommitmentPaymentModal from '@/features/shared/InputFinancing/components/InitiateCommitmentPaymentModal';
import InputFinancingTabBar from '@/features/shared/InputFinancing/components/InputFinancingTabBar';
import ReviewSubscriptionModal from '@/features/shared/InputFinancing/components/ReviewSubscriptionModal';
import TableRowActionMenu from '@/features/shared/InputFinancing/components/TableRowActionMenu';
import { useInputFinancingContext } from '@/features/shared/InputFinancing/config/InputFinancingContext';
import {
  EXPORT_FORMAT_OPTIONS,
  getSubscriberStatusTone,
  SUBSCRIBER_STATUS_LABELS,
  SUBSCRIBER_STATUS_TO_VIEW_TYPE,
} from '@/features/shared/InputFinancing/utils/inputFinancingHelpers';
import { getSubscriberListCellValue } from '@/features/shared/InputFinancing/utils/subscriberListTableCells';
import { useAppSelector } from '@/hooks';
import { useExportAllPages } from '@/hooks/useExportAllPages';
import {
  exportSubscribersForInputFinancing,
  getSubscribersForInputFinancing,
} from '@/services/organization/input-financing/inputfinancing.service';
import type { GetSubscribersForInputFinancingResponse } from '@/services/organization/input-financing/inputfinancing.service.types';
import { selectActiveOrganizationCode } from '@/states/slices/authReducer';
import { selectBusinessCode } from '@/states/slices/businessReducer';
import { downloadFileFromResponse } from '@/utils/downloadFileFromResponse';
import { exportRowsToCsv } from '@/utils/exportRowsToCsv';
import { exportTableToPdf } from '@/utils/exportTableToPdf';
import { ExportFormat } from '@/utils/functions/Enums';
import { getApiErrorMessage } from '@/utils/getApiErrorMessage';

type SubscriberRow = GetSubscribersForInputFinancingResponse['data'][number];

export interface MembershipSubscribersTabProps {
  /** Controlled open state for the Add Subscriber drawer. */
  addSubscriberOpen?: boolean;
  /** Called when the Add Subscriber drawer open state changes. */
  onAddSubscriberOpenChange?: (open: boolean) => void;
  /** When false, hides the inline Add Subscriber button in the description row. */
  showRowAddButton?: boolean;
}

/**
 * Resolves CSS classes for a subscribers table body cell.
 *
 * @param columnId - Column identifier from the table config.
 * @returns Tailwind class string for the cell.
 */
const getCellClassName = (columnId: SubscriberTableColumnId): string => {
  if (columnId === 'subscriberName') {
    return 'max-w-[140px] truncate text-[#1e1e1e]';
  }
  if (columnId === 'createdBy' || columnId === 'package') {
    return 'max-w-[120px] truncate';
  }
  if (
    columnId === 'totalFinancing' ||
    columnId === 'inputValue' ||
    columnId === 'totalRepayable' ||
    columnId === 'totalRepaid' ||
    columnId === 'outstandingBalance'
  ) {
    return 'max-w-[100px] truncate';
  }
  if (columnId === 'riskLevel') {
    return 'text-[#1e1e1e]';
  }
  return '';
};

/**
 * Agent POV subscribers tab with status sub-tabs backed by the input financing subscribers API.
 */
const MembershipSubscribersTab: React.FC<MembershipSubscribersTabProps> = ({
  addSubscriberOpen,
  onAddSubscriberOpenChange,
  showRowAddButton = true,
}) => {
  const businessCode = useAppSelector(selectBusinessCode);
  const organizationCode = useAppSelector(selectActiveOrganizationCode);
  const navigate = useNavigate();
  const { getSubscriberDetailPath } = useInputFinancingContext();

  const [activeStatusTab, setActiveStatusTab] = useState<SubscriberStatusTab>('pending-approval');
  const [subscribers, setSubscribers] = useState<SubscriberRow[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState<boolean>(false);
  const [internalAddSubscriberOpen, setInternalAddSubscriberOpen] = useState<boolean>(false);
  const [pageNumber, setPageNumber] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [reviewSubscriptionId, setReviewSubscriptionId] = useState<number | null>(null);
  const [reviewSubscriberName, setReviewSubscriberName] = useState<string>('');
  const [paymentRow, setPaymentRow] = useState<SubscriberRow | null>(null);
  const pageSize = 10;
  const tableColumns = useMemo(
    () => getMembershipSubscriberTableColumns(activeStatusTab),
    [activeStatusTab],
  );

  const isAddSubscriberOpen = addSubscriberOpen ?? internalAddSubscriberOpen;

  
  const statusLabel = SUBSCRIBER_STATUS_LABELS[activeStatusTab];
  const statusTone = getSubscriberStatusTone(activeStatusTab);


  const setIsAddSubscriberOpen = useCallback(
    (open: boolean): void => {
      if (onAddSubscriberOpenChange) {
        onAddSubscriberOpenChange(open);
        return;
      }
      setInternalAddSubscriberOpen(open);
    },
    [onAddSubscriberOpenChange],
  );

  const fetchSubscribers = useCallback(async (): Promise<void> => {
    if (!businessCode || !organizationCode) return;
    setLoading(true);
    setError(null);
    try {
      const response = await getSubscribersForInputFinancing({
        businessCode,
        organizationCode,
        viewType: SUBSCRIBER_STATUS_TO_VIEW_TYPE[activeStatusTab],
        pageNumber,
        pageSize,
      });
      if (!response.succeeded) {
        setError(response.message.trim() || 'Unable to load subscribers.');
        setSubscribers([]);
        setTotalPages(1);
        return;
      }
      setSubscribers(Array.isArray(response.data) ? response.data : []);
      setTotalPages(
        typeof response.totalPages === 'number' && response.totalPages > 0 ? response.totalPages : 1,
      );
    } catch (fetchError) {
      console.error('Failed to fetch input financing subscribers', fetchError);
      setError(getApiErrorMessage(fetchError, 'Unable to load subscribers.'));
      setSubscribers([]);
      setTotalPages(1);
    } finally {
      setLoading(false);
    }
  }, [businessCode, organizationCode, activeStatusTab, pageNumber]);

  useEffect(() => {
    void fetchSubscribers();
  }, [fetchSubscribers]);

  /**
   * Switches status sub-tab and resets pagination to page 1 in one update cycle.
   *
   * @param nextTab - Status tab to activate.
   */
  const handleStatusTabChange = (nextTab: SubscriberStatusTab): void => {
    setActiveStatusTab(nextTab);
    setPageNumber(1);
  };

  const handlePageChange = (nextPage: number): void => {
    if (nextPage < 1 || nextPage > totalPages) return;
    setPageNumber(nextPage);
  };

  const { fetchAll: fetchAllSubscribers } = useExportAllPages<SubscriberRow>({
    fetchPage: async (pageNumber, pageSize) => {
      if (!businessCode || !organizationCode) {
        return { rows: [], totalPages: 1 };
      }
      const response = await getSubscribersForInputFinancing({
        businessCode,
        organizationCode,
        viewType: SUBSCRIBER_STATUS_TO_VIEW_TYPE[activeStatusTab],
        pageNumber,
        pageSize,
      });
      if (!response.succeeded) {
        return { rows: [], totalPages: 1 };
      }
      return {
        rows: Array.isArray(response.data) ? response.data : [],
        totalPages:
          typeof response.totalPages === 'number' && response.totalPages > 0
            ? response.totalPages
            : 1,
      };
    },
  });

  const exportColumns = useMemo(
    () => tableColumns.filter((c) => c.id !== 'sn' && c.id !== 'action'),
    [tableColumns],
  );

  const handleExport = useCallback(
    async (_filters: unknown, format: string): Promise<void> => {
      if (!businessCode || !organizationCode || exporting) return;
      setExporting(true);
      try {
        const allRows = await fetchAllSubscribers();
        if (allRows.length === 0) {
          toast.error('No subscribers to export.');
          return;
        }

        const headers = exportColumns.map((c) => c.label);
        const rows = allRows.map((row, idx) =>
          exportColumns.map((c) =>
            c.id === 'status'
              ? statusLabel
              : String(
                  getSubscriberListCellValue(c.id, row, {
                    serialNumber: idx + 1,
                    statusLabel,
                  }),
                ),
          ),
        );

        if (format === 'pdf') {
          exportTableToPdf({
            title: `${statusLabel} Subscribers`,
            headers,
            rows,
            fileName: `${activeStatusTab}_subscriptions`,
          });
          toast.success('PDF export downloaded.');
          return;
        }

        exportRowsToCsv({ headers, rows, fileName: `${activeStatusTab}_subscriptions` });
        toast.success('CSV export downloaded.');
      } catch (exportError) {
        console.error('Failed to export input financing subscribers', exportError);
        toast.error('Failed to export subscribers.');
      } finally {
        setExporting(false);
      }
    },
    [businessCode, organizationCode, exporting, fetchAllSubscribers, exportColumns, statusLabel, activeStatusTab],
  );

  const handleViewSubscriber = useCallback(
    (row: SubscriberRow): void => {
      void navigate(
        getSubscriberDetailPath(row.subscriptionId, SUBSCRIBER_STATUS_TO_VIEW_TYPE[activeStatusTab]),
        {
          state: {
            subscriberName: row.subscriberName,
            packageName: row.packageName,
            subscriberUserId: row.subscriberUserId,
            subscribedOn: row.subscribedOn,
            rejectedOn: row.rejectedOn,
          },
        },
      );
    },
    [activeStatusTab, getSubscriberDetailPath, navigate],
  );

  const columns = useMemo((): AppTableColumn<SubscriberRow>[] => {
    return tableColumns
      .filter((column) => column.id !== 'sn')
      .map((column) => ({
        key: column.id,
        header: column.label,
        cellClassName: getCellClassName(column.id),
        render: (row, _index, serialNumber) => {
          if (column.id === 'status') {
            return <StatusBadge label={statusLabel} tone={statusTone} />;
          }

          if (column.id === 'action') {
            return (
              <TableRowActionMenu
                tabType="subscribers"
                onView={() => handleViewSubscriber(row)}
                onReview={
                  activeStatusTab === 'pending-approval'
                    ? () => {
                      setReviewSubscriptionId(row.subscriptionId);
                      setReviewSubscriberName(row.subscriberName);
                    }
                    : undefined
                }
                onInitiatePayment={
                  activeStatusTab === 'pending-commitment'
                    ? () => setPaymentRow(row)
                    : undefined
                }
                initiatePaymentLabel={
                  activeStatusTab === 'pending-commitment' ? 'Collect Commitment' : undefined
                }
              />
            );
          }

          if (column.id === 'subscriberName') {
            return (
              <span className="text-[#1e1e1e]">{getSubscriberListCellValue(column.id, row)}</span>
            );
          }

          return getSubscriberListCellValue(column.id, row, {
            serialNumber,
            statusLabel,
          });
        },
      }));
  }, [tableColumns, statusLabel, statusTone, handleViewSubscriber, activeStatusTab]);

  return (
    <div className="bg-white">
      <div className="">
        <InputFinancingTabBar
          items={MEMBERSHIP_SUBSCRIBER_STATUS_TABS}
          activeTab={activeStatusTab}
          onTabChange={handleStatusTabChange}
          variant="secondary"
        />
      </div>

      {showRowAddButton && (
        <div className="flex justify-end px-4 pt-4">
          <button
            type="button"
            onClick={() => setIsAddSubscriberOpen(true)}
            className="inline-flex items-center gap-2 rounded-[14px] border border-[#059669] bg-[#059669] px-4 py-2 text-[14px] text-white shadow-[0px_1px_2px_0px_rgba(12,156,111,0.48)] hover:bg-[#047857]"
          >
            <Plus className="h-4 w-4" />
            Add Subscriber
          </button>
        </div>
      )}

      <div className="p-4 pt-4">
        <div className="overflow-x-auto">
          <AppTable<SubscriberRow>
            columns={columns}
            data={error ? [] : subscribers}
            rowKey={(row) => `${row.subscriptionId}-${row.subscriberUserId}`}
            isLoading={loading}
            loadingMessage="Loading subscribers..."
            emptyMessage={
              error ? <span className="text-[#D14343]">{error}</span> : 'No subscribers found.'
            }
            showSerialNumber
            serialNumberOffset={(pageNumber - 1) * pageSize}
            description={
              <span className="font-medium text-[#686868]">
                {MEMBERSHIP_SUBSCRIBER_STATUS_DESCRIPTIONS[activeStatusTab]}
              </span>
            }
            exportConfig={{
              formats: [
                { label: 'CSV', value: 'csv' },
                { label: 'PDF', value: 'pdf' },
              ],
              onExport: handleExport,
              isExporting: exporting,
            }}
            pagination={{
              pageNumber,
              totalPages,
              onPageChange: handlePageChange,
              disabled: loading,
            }}
          />
        </div>
      </div>

      <AddSubscriberDrawer
        isOpen={isAddSubscriberOpen}
        onClose={() => setIsAddSubscriberOpen(false)}
        businessCode={businessCode}
        organizationCode={organizationCode || null}
        onSuccess={() => void fetchSubscribers()}
      />

      <ReviewSubscriptionModal
        isOpen={reviewSubscriptionId != null}
        businessCode={businessCode}
        organizationCode={organizationCode || null}
        subscriptionId={reviewSubscriptionId}
        subscriberName={reviewSubscriberName}
        onClose={() => {
          setReviewSubscriptionId(null);
          setReviewSubscriberName('');
        }}
      />

      <InitiateCommitmentPaymentModal
        isOpen={paymentRow != null}
        businessCode={businessCode}
        organizationCode={organizationCode || null}
        subscriptionId={paymentRow?.subscriptionId ?? null}
        subscriberUserId={paymentRow?.subscriberUserId ?? null}
        subscriberName={paymentRow?.subscriberName}
        packageName={paymentRow?.packageName}
        totalCommitmentRequired={paymentRow?.commitmentValue ?? 0}
        amountPaidSoFar={paymentRow?.commitmentPaid ?? 0}
        outstandingBalance={paymentRow?.commitmentBalance ?? 0}
        onClose={() => setPaymentRow(null)}
        onSuccess={() => void fetchSubscribers()}
      />
    </div>
  );
};

export default MembershipSubscribersTab;
