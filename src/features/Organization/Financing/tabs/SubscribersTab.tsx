import { Plus } from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';

import AddSubscriberDrawer from '../components/AddSubscriberDrawer';
import InitiateCommitmentPaymentModal from '../components/InitiateCommitmentPaymentModal';
import InputFinancingTabBar from '../components/InputFinancingTabBar';
import ReviewSubscriptionModal from '../components/ReviewSubscriptionModal';
import TableRowActionMenu from '../components/TableRowActionMenu';
import { useInputFinancingContextOptional } from '../config/InputFinancingContext';
import {
  getSubscriberTableColumns,
  type SubscriberTableColumnId,
} from '../config/subscriberTableConfig';
import {
  getSubscriberStatusDescriptions,
  getSubscriberStatusTabs,
  type SubscriberStatusTab,
} from '../data/inputFinancingMockData';
import {
  EXPORT_FORMAT_OPTIONS,
  getSubscriberStatusTone,
  SUBSCRIBER_STATUS_LABELS,
  SUBSCRIBER_STATUS_TO_VIEW_TYPE,
} from '../utils/inputFinancingHelpers';
import { getSubscriberListCellValue } from '../utils/subscriberListTableCells';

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

const HEADER_CELL_CLASS = 'px-4 py-3 text-left text-[12px] font-medium text-[#686868]';
const BODY_CELL_CLASS = 'px-4 py-3 text-[13px] text-[#686868]';

/**
 * Subscribers tab with status sub-tabs backed by the input financing subscribers API.
 */
const SubscribersTab: React.FC<SubscribersTabProps> = ({
  addSubscriberOpen,
  onAddSubscriberOpenChange,
  showRowAddButton = true,
}) => {
  const businessCode = useAppSelector(selectBusinessCode);
  const navigate = useNavigate();
  const { pov, isAgent, getSubscriberDetailPath } = useInputFinancingContextOptional();
  const statusDescriptions = useMemo(() => getSubscriberStatusDescriptions(pov), [pov]);
  const statusTabs = useMemo(() => getSubscriberStatusTabs(pov), [pov]);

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
    () => getSubscriberTableColumns(pov, activeStatusTab),
    [pov, activeStatusTab],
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

  const fetchSubscribers = useCallback(async (): Promise<void> => {
    if (!businessCode) return;
    setLoading(true);
    setError(null);
    try {
      const response = await getSubscribersForInputFinancing({
        businessCode,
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
  }, [businessCode, activeStatusTab, pageNumber]);

  useEffect(() => {
    void fetchSubscribers();
  }, [fetchSubscribers]);

  useEffect(() => {
    setPageNumber(1);
  }, [activeStatusTab]);

  const handlePageChange = (nextPage: number): void => {
    if (nextPage < 1 || nextPage > totalPages) return;
    setPageNumber(nextPage);
  };

  const handleExport = async (format: ExportFormat): Promise<void> => {
    if (!businessCode || exporting) return;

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
          pov,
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

  const handleViewSubscriber = (row: SubscriberRow): void => {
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
  };

  const statusLabel = SUBSCRIBER_STATUS_LABELS[activeStatusTab];
  const statusTone = getSubscriberStatusTone(activeStatusTab);
  const columnCount = tableColumns.length;

  const renderCell = (
    columnId: SubscriberTableColumnId,
    row: SubscriberRow,
    index: number,
  ): React.ReactNode => {
    if (columnId === 'status') {
      return <StatusBadge label={statusLabel} tone={statusTone} />;
    }

    if (columnId === 'action') {
      return (
        <TableRowActionMenu
          tabType="subscribers"
          onView={() => handleViewSubscriber(row)}
          onReview={
            isAgent && activeStatusTab === 'pending-approval'
              ? () => {
                setReviewSubscriptionId(row.subscriptionId);
                setReviewSubscriberName(row.subscriberName);
              }
              : undefined
          }
          onInitiatePayment={
            isAgent && activeStatusTab === 'pending-commitment'
              ? () => setPaymentRow(row)
              : undefined
          }
          initiatePaymentLabel={
            isAgent && activeStatusTab === 'pending-commitment'
              ? 'Collect Commitment'
              : undefined
          }
        />
      );
    }

    if (columnId === 'subscriberName') {
      return (
        <span className="text-[#1e1e1e]">
          {getSubscriberListCellValue(columnId, row)}
        </span>
      );
    }

    return getSubscriberListCellValue(columnId, row, {
      serialNumber: (pageNumber - 1) * pageSize + index + 1,
      statusLabel,
    });
  };

  const getCellClassName = (columnId: SubscriberTableColumnId): string => {
    if (columnId === 'subscriberName') {
      return `${BODY_CELL_CLASS} max-w-[140px] truncate text-[#1e1e1e]`;
    }
    if (columnId === 'createdBy' || columnId === 'package') {
      return `${BODY_CELL_CLASS} max-w-[120px] truncate`;
    }
    if (
      columnId === 'totalFinancing' ||
      columnId === 'inputValue' ||
      columnId === 'totalRepayable' ||
      columnId === 'totalRepaid' ||
      columnId === 'outstandingBalance'
    ) {
      return `${BODY_CELL_CLASS} max-w-[100px] truncate`;
    }
    if (columnId === 'riskLevel') {
      return `${BODY_CELL_CLASS} text-[#1e1e1e]`;
    }
    return BODY_CELL_CLASS;
  };

  return (
    <div className="bg-white">
      <div className="">
        <InputFinancingTabBar
          items={statusTabs}
          activeTab={activeStatusTab}
          onTabChange={setActiveStatusTab}
          variant="secondary"
        />
      </div>

      <div className="flex flex-col gap-4 p-4 lg:flex-row lg:items-center lg:justify-between">
        <p className="text-[13px] font-medium text-[#686868]">
          {statusDescriptions[activeStatusTab]}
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
              {isAgent ? 'Add Subscriber' : 'Add Subscribers'}
            </button>
          )}
        </div>
      </div>

      <div className="p-4 pt-0">
        <div className="overflow-x-auto rounded-[12px] border border-[#efeff3]">
          <table className="min-w-full">
            <thead className="bg-[#fafafa]">
              <tr>
                {tableColumns.map((column) => (
                  <th key={column.id} className={HEADER_CELL_CLASS}>
                    {column.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#efeff3]">
              {loading && (
                <tr>
                  <td className="p-6 text-center text-[13px] text-[#686868]" colSpan={columnCount}>
                    Loading subscribers...
                  </td>
                </tr>
              )}
              {!loading && error && (
                <tr>
                  <td className="p-6 text-center text-[13px] text-[#D14343]" colSpan={columnCount}>
                    {error}
                  </td>
                </tr>
              )}
              {!loading && !error && subscribers.length === 0 && (
                <tr>
                  <td className="p-6 text-center text-[13px] text-[#686868]" colSpan={columnCount}>
                    No subscribers found.
                  </td>
                </tr>
              )}
              {!loading &&
                !error &&
                subscribers.map((row, index) => (
                  <tr
                    key={`${row.subscriptionId}-${row.subscriberUserId}`}
                    className="hover:bg-[#fafafa]"
                  >
                    {tableColumns.map((column) => (
                      <td key={column.id} className={getCellClassName(column.id)}>
                        {renderCell(column.id, row, index)}
                      </td>
                    ))}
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

      <ReviewSubscriptionModal
        isOpen={reviewSubscriptionId != null}
        businessCode={businessCode}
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

export default SubscribersTab;
