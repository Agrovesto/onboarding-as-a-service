import { Plus } from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';

import StatusBadge from '@/components/common/StatusBadge';
import AppTable, { type AppTableColumn } from '@/components/ui/AppTable';
import TableExportMenu from '@/components/ui/TableExportMenu';
import {
  getOrganizationSubscriberTableColumns,
  type SubscriberTableColumnId,
} from '@/features/Organization/Financing/config/organizationSubscriberTableConfig';
import {
  ORGANIZATION_SUBSCRIBER_STATUS_DESCRIPTIONS,
  ORGANIZATION_SUBSCRIBER_STATUS_TABS,
  type SubscriberStatusTab,
} from '@/features/Organization/Financing/data/organizationSubscriberStatusTabs';
import AddSubscriberDrawer from '@/features/shared/InputFinancing/components/AddSubscriberDrawer';
import InputFinancingTabBar from '@/features/shared/InputFinancing/components/InputFinancingTabBar';
import TableRowActionMenu from '@/features/shared/InputFinancing/components/TableRowActionMenu';
import { useInputFinancingContext } from '@/features/shared/InputFinancing/config/InputFinancingContext';
import {
  EXPORT_FORMAT_OPTIONS,
  getRiskLevelTextClass,
  getSubscriptionStatusNameTone,
  SUBSCRIBER_STATUS_LABELS,
  SUBSCRIBER_STATUS_TO_VIEW_TYPE,
} from '@/features/shared/InputFinancing/utils/inputFinancingHelpers';
import { getSubscriberListCellValue } from '@/features/shared/InputFinancing/utils/subscriberListTableCells';
import { useAppSelector } from '@/hooks';
import {
  exportSubscribersForInputFinancing,
  getSubscribersForInputFinancing,
} from '@/services/organization/input-financing/inputfinancing.service';
import type { GetSubscribersForInputFinancingResponse } from '@/services/organization/input-financing/inputfinancing.service.types';
import { selectActiveOrganizationCode } from '@/states/slices/authReducer';
import { selectBusinessCode } from '@/states/slices/businessReducer';
import { downloadFileFromResponse } from '@/utils/downloadFileFromResponse';
import { ExportFormat } from '@/utils/functions/Enums';
import { getApiErrorMessage } from '@/utils/getApiErrorMessage';

type SubscriberRow = GetSubscribersForInputFinancingResponse['data'][number];

export interface SubscribersTabProps {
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
  if (columnId === 'type' || columnId === 'createdBy' || columnId === 'location' || columnId === 'package' || columnId === 'agent') {
    return 'max-w-[120px] truncate';
  }
  if (
    columnId === 'totalFinancing' ||
    columnId === 'inputValue' ||
    columnId === 'totalRepayable' ||
    columnId === 'totalRepaid' ||
    columnId === 'outstandingBalance' ||
    columnId === 'commitment' ||
    columnId === 'commitmentPaid' ||
    columnId === 'commitmentBalance' ||
    columnId === 'recovery' ||
    columnId === 'nextDue' ||
    columnId === 'completedOn' ||
    columnId === 'daysOverdue'
  ) {
    return 'max-w-[100px] truncate';
  }
  if (columnId === 'riskLevel') {
    return 'text-[#1e1e1e]';
  }
  return '';
};

/**
 * Organization POV subscribers tab with status sub-tabs backed by the input financing subscribers API.
 */
const SubscribersTab: React.FC<SubscribersTabProps> = ({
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
  const pageSize = 10;
  const tableColumns = useMemo(
    () => getOrganizationSubscriberTableColumns(activeStatusTab),
    [activeStatusTab],
  );

  const isAddSubscriberOpen = addSubscriberOpen ?? internalAddSubscriberOpen;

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

  // fetch subscribers for input financing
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
        activeRole: 'Organization',
      });
      if (!response.succeeded) {
        setError(response.message.trim() || 'Unable to load subscribers.');
        setSubscribers([]);
        setTotalPages(1);
        return;
      }
      const rows = Array.isArray(response.data) ? response.data : [];
      setSubscribers(rows);
      setTotalPages(
        typeof response.totalPages === 'number' && response.totalPages > 0
          ? response.totalPages
          : Math.max(1, Math.ceil((response.count > 0 ? response.count : rows.length) / pageSize)),
      );
    } catch (fetchError) {
      console.error('Failed to fetch input financing subscribers', fetchError);
      setError(getApiErrorMessage(fetchError, 'Unable to load subscribers.'));
      setSubscribers([]);
      setTotalPages(1);
    } finally {
      setLoading(false);
    }
  }, [businessCode, organizationCode, activeStatusTab, pageNumber, pageSize]);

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

  const handleExport = async (format: ExportFormat): Promise<void> => {
    if (!businessCode || !organizationCode || exporting) return;

    if (format === ExportFormat.PDF) {
      if (subscribers.length === 0) {
        toast.error('No subscribers to export.');
        return;
      }
      setExporting(true);
      try {
        const { exportSubscribersToPdf } = await import(
          '@/features/shared/InputFinancing/utils/exportSubscribersToPdf'
        );
        exportSubscribersToPdf(
          subscribers,
          SUBSCRIBER_STATUS_LABELS[activeStatusTab],
          `${activeStatusTab}_subscriptions`,
          'organization',
          activeStatusTab,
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
        { businessCode, organizationCode },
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

  // navigate to subscriber detail page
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
            const subscriptionStatusName = row.subscriptionStatusName.trim() || '—';
            return (
              <StatusBadge
                label={subscriptionStatusName}
                tone={getSubscriptionStatusNameTone(subscriptionStatusName)}
              />
            );
          }

          if (column.id === 'action') {
            return (
              <TableRowActionMenu
                tabType="subscribers"
                onView={() => handleViewSubscriber(row)}
              />
            );
          }

          if (column.id === 'riskLevel') {
            return (
              <span className={getRiskLevelTextClass(row.riskLevel)}>
                {getSubscriberListCellValue(column.id, row)}
              </span>
            );
          }

          if (column.id === 'subscriberName') {
            return (
              <span className="text-[#1e1e1e]">
                {getSubscriberListCellValue(column.id, row)}
              </span>
            );
          }

          return getSubscriberListCellValue(column.id, row, {
            serialNumber,
          });
        },
      }));
  }, [tableColumns, handleViewSubscriber]);

  return (
    <div className="bg-white">
      <div className="">
        <InputFinancingTabBar
          items={ORGANIZATION_SUBSCRIBER_STATUS_TABS}
          activeTab={activeStatusTab}
          onTabChange={handleStatusTabChange}
          variant="secondary"
        />
      </div>

      <div className="flex flex-col gap-4 p-4 lg:flex-row lg:items-center lg:justify-between">
        <p className="text-[13px] font-medium text-[#686868]">
          {ORGANIZATION_SUBSCRIBER_STATUS_DESCRIPTIONS[activeStatusTab]}
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <TableExportMenu<ExportFormat>
            options={EXPORT_FORMAT_OPTIONS}
            onExport={(format) => void handleExport(format)}
            exporting={exporting}
          />
          {showRowAddButton && (
            <button
              type="button"
              onClick={() => setIsAddSubscriberOpen(true)}
              className="inline-flex items-center gap-2 rounded-[14px] border border-[#059669] bg-[#059669] px-4 py-2 text-[14px] text-white shadow-[0px_1px_2px_0px_rgba(12,156,111,0.48)] hover:bg-[#047857]"
            >
              <Plus className="h-4 w-4" />
              Add Subscribers
            </button>
          )}
        </div>
      </div>

      <div className="p-4 pt-0">
        <div className="overflow-x-auto">
          <AppTable<SubscriberRow>
            columns={columns}
            data={error ? [] : subscribers}
            rowKey={(row) => `${row.subscriptionId}-${row.subscriberUserId}`}
            isLoading={loading}
            loadingMessage="Loading subscribers..."
            emptyMessage={
              error ? (
                <span className="text-[#D14343]">{error}</span>
              ) : (
                'No subscribers found.'
              )
            }
            showSerialNumber
            serialNumberOffset={(pageNumber - 1) * pageSize}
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
    </div>
  );
};

export default SubscribersTab;
