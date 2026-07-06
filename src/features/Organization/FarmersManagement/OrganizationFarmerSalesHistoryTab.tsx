import { Menu, Transition } from '@headlessui/react';
import { ChevronDown, Filter } from 'lucide-react';
import type { ReactNode } from 'react';
import { Fragment, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';

import { Average_Sale_Value_Icon, Revenue_Icon, Volume_Sold_Icon } from '@/assets/images';
import TableExportMenu from '@/components/ui/TableExportMenu';
import { nairaFormatter } from '@/features/Organization/FarmersManagement/organizationFarmerFormatters';
import {
  exportSalesHistoryToCsv,
  formatSalesTableDate,
  getDisplayProductSold,
  getDisplayUnitPriceNumber,
  getPaymentStatusLabel,
  getSalesRowRawDate,
  getTotalValueNumber,
} from '@/features/Organization/FarmersManagement/utils/exportSalesHistory';
import {
  getOrganizationFarmerSalesHistory,
  getOrganizationFarmerSalesOverview,
} from '@/services/organization';
import type {
  GetOrganizationFarmerSalesOverviewResponse,
  OrganizationFarmerSalesHistoryItem,
} from '@/services/organization/type';
import {
  CLIENT_TABLE_EXPORT_OPTIONS,
  type ClientTableExportFormat,
} from '@/utils/clientTableExportOptions';

type SalesPaymentFilter = 'all' | 'paid' | 'pending' | 'cancelled';

type SalesPaymentFilterBucket = 'paid' | 'pending' | 'cancelled' | 'other';

const getPaymentFilterBucket = (row: OrganizationFarmerSalesHistoryItem): SalesPaymentFilterBucket => {
  const raw = (row.paymentStatus ?? row.status ?? '').toLowerCase();
  if (raw.includes('cancel')) return 'cancelled';
  if (raw.includes('pending')) return 'pending';
  if (raw.includes('paid')) return 'paid';
  return 'other';
};

type SalesOverviewData = GetOrganizationFarmerSalesOverviewResponse['data'];

const renderSalesOverviewPrimaryLine = (
  loading: boolean,
  overview: SalesOverviewData | null,
  renderValue: (data: SalesOverviewData) => string,
): ReactNode => {
  if (loading) {
    return <p className="h-6 w-6 border-2 border-[#686868] border-dashed rounded-full animate-spin"></p>;
  }
  if (overview) {
    return (
      <p className="mt-1 text-[20px] font-semibold text-[#212121]">{renderValue(overview)}</p>
    );
  }
  return <p className="mt-1 text-[15px] font-semibold text-[#686868]">—</p>;
};

const paymentStatusPillClass = (bucket: SalesPaymentFilterBucket): string => {
  switch (bucket) {
    case 'paid':
      return 'bg-[#d1fae5] text-[#059669]';
    case 'pending':
      return 'bg-[#ffedd5] text-[#c2410c]';
    case 'cancelled':
      return 'bg-[#f4f4f5] text-[#52525b]';
    default:
      return 'bg-[#f4f4f5] text-[#686868]';
  }
};

interface OrganizationFarmerSalesHistoryTabProps {
  farmerUserId: string;
  businessCode: string | null;
}

const OrganizationFarmerSalesHistoryTab = ({
  farmerUserId,
  businessCode,
}: OrganizationFarmerSalesHistoryTabProps) => {
  const [salesHistoryRows, setSalesHistoryRows] = useState<OrganizationFarmerSalesHistoryItem[]>([]);
  const [salesHistoryLoading, setSalesHistoryLoading] = useState<boolean>(false);
  const [salesHistoryError, setSalesHistoryError] = useState<string | null>(null);
  const [salesOverview, setSalesOverview] = useState<SalesOverviewData | null>(null);
  const [salesOverviewError, setSalesOverviewError] = useState<string | null>(null);
  const [salesPaymentFilter, setSalesPaymentFilter] = useState<SalesPaymentFilter>('all');
  const [exporting, setExporting] = useState<boolean>(false);

  const salesRowsFiltered = useMemo(() => {
    if (salesPaymentFilter === 'all') return salesHistoryRows;
    return salesHistoryRows.filter((row) => getPaymentFilterBucket(row) === salesPaymentFilter);
  }, [salesHistoryRows, salesPaymentFilter]);

  const handleExportSales = async (format: ClientTableExportFormat): Promise<void> => {
    if (salesRowsFiltered.length === 0) {
      toast.error('No rows to export.');
      return;
    }

    if (format === 'pdf') {
      setExporting(true);
      try {
        const { exportSalesHistoryToPdf } = await import(
          '@/features/Organization/FarmersManagement/utils/exportSalesHistory'
        );
        exportSalesHistoryToPdf(salesRowsFiltered, farmerUserId);
        toast.success('Export downloaded.');
      } catch (exportError) {
        console.error('Failed to export sales history PDF', exportError);
        toast.error('Failed to export sales history.');
      } finally {
        setExporting(false);
      }
      return;
    }

    exportSalesHistoryToCsv(salesRowsFiltered, farmerUserId);
    toast.success('Export downloaded.');
  };


  // fetch sales history
  useEffect(() => {
    if (!farmerUserId) return;
    const loadSales = async (): Promise<void> => {
      setSalesHistoryLoading(true);
      setSalesHistoryError(null);
      setSalesOverviewError(null);
      setSalesPaymentFilter('all');

      const overviewPromise = businessCode
        ? getOrganizationFarmerSalesOverview({ farmerUserId, businessCode })
        : Promise.resolve(null);

      try {
        const [histResponse, ovResponse] = await Promise.all([
          getOrganizationFarmerSalesHistory({ farmerUserId }),
          overviewPromise,
        ]);

        if (!histResponse.succeeded) {
          setSalesHistoryError(histResponse.message || 'Unable to load sales history.');
          setSalesHistoryRows([]);
        } else {
          setSalesHistoryRows(Array.isArray(histResponse.data) ? histResponse.data : []);
        }

        if (!businessCode) {
          setSalesOverview(null);
        } else if (ovResponse && !ovResponse.succeeded) {
          setSalesOverview(null);
          setSalesOverviewError(ovResponse.message || 'Unable to load sales overview.');
        } else if (ovResponse?.data) {
          setSalesOverview(ovResponse.data);
        } else {
          setSalesOverview(null);
        }
      } catch (error) {
        console.error('Failed to fetch organization farmer sales data', error);
        setSalesHistoryError('Unable to load sales history.');
        setSalesHistoryRows([]);
        setSalesOverview(null);
        setSalesOverviewError('Unable to load sales overview.');
      } finally {
        setSalesHistoryLoading(false);
      }
    };
    void loadSales();
  }, [farmerUserId, businessCode]);



  return (
    <div className="mx-4 mb-8 space-y-4">
      <div className=" bg-white p-4 ">


        <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="flex flex-col  gap-4 rounded-[16px] border border-[#e4e4e6] bg-white p-4">
            <div className="">
              <img src={Volume_Sold_Icon} alt="Volume Sold" className="" />
            </div>
            <div>
              <p className="text-[13px] text-[#686868]">Total Volume Sold</p>
              {renderSalesOverviewPrimaryLine(
                salesHistoryLoading,
                salesOverview,
                (o) => `${o.totalVolumeSold.toLocaleString('en-NG')} Units`,
              )}
            </div>
          </div>
          <div className="flex flex-col gap-4 rounded-[16px] border border-[#e4e4e6] bg-white p-4">
            <div className="">
              <img src={Revenue_Icon} alt="Revenue" className="" />
            </div>
            <div>
              <p className="text-[13px] text-[#686868]">Total Revenue</p>
              {renderSalesOverviewPrimaryLine(
                salesHistoryLoading,
                salesOverview,
                (o) => nairaFormatter.format(o.totalRevenue),
              )}
            </div>
          </div>
          <div className="flex flex-col gap-4 rounded-[16px] border border-[#e4e4e6] bg-white p-4">
            <div className="">
              <img src={Average_Sale_Value_Icon} alt="Average Sale Value" className="" />
            </div>
            <div>
              <p className="text-[13px] text-[#686868]">Average Sale Value</p>
              {renderSalesOverviewPrimaryLine(
                salesHistoryLoading,
                salesOverview,
                (o) => nairaFormatter.format(o.averageSalesValue),
              )}
            </div>
          </div>
        </div>
        {!salesHistoryLoading && salesOverviewError && businessCode && (
          <p className="mb-4 text-[12px] text-[#D14343]">{salesOverviewError}</p>
        )}
        {!salesHistoryLoading && !businessCode && (
          <p className="mb-4 text-[12px] text-[#686868]">
            Sales overview is unavailable without a business code; history below may still load.
          </p>
        )}

        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-end">
          <Menu as="div" className="relative inline-block text-left">
            <Menu.Button
              type="button"
              className="inline-flex w-full items-center justify-center gap-2 rounded-[12px] border border-[#e4e4e6] bg-white px-4 py-2 text-[13px] font-medium text-[#1e1e1e] shadow-sm hover:bg-[#fafafa] sm:w-auto"
            >
              <Filter className="h-4 w-4 text-[#686868]" aria-hidden />
              Filter
              <ChevronDown className="h-4 w-4 text-[#686868]" aria-hidden />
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
              <Menu.Items className="absolute right-0 z-20 mt-2 w-48 origin-top-right rounded-[12px] border border-[#e4e4e6] bg-white py-1 shadow-lg focus:outline-none">
                {(
                  [
                    ['all', 'All'],
                    ['paid', 'Paid'],
                    ['pending', 'Pending'],
                    ['cancelled', 'Cancelled'],
                  ] as const
                ).map(([value, label]) => (
                  <Menu.Item key={value}>
                    {({ active }) => (
                      <button
                        type="button"
                        onClick={() => setSalesPaymentFilter(value)}
                        className={`${active ? 'bg-[#f1f1f3]' : ''
                          } block w-full px-4 py-2 text-left text-[13px] ${salesPaymentFilter === value ? 'font-semibold text-[#059669]' : 'text-[#1e1e1e]'
                          }`}
                      >
                        {label}
                      </button>
                    )}
                  </Menu.Item>
                ))}
              </Menu.Items>
            </Transition>
          </Menu>
          <TableExportMenu
            options={CLIENT_TABLE_EXPORT_OPTIONS}
            onExport={(format) => void handleExportSales(format)}
            disabled={salesRowsFiltered.length === 0 || salesHistoryLoading}
            exporting={exporting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-[12px] border border-[#e4e4e6] bg-white px-4 py-2 text-[13px] font-medium text-[#686868] hover:bg-[#fafafa] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
          />
        </div>

        <div className="overflow-x-auto rounded-[12px] border border-[#efeff3]">
          <table className="min-w-full">
            <thead className="bg-[#fafafa]">
              <tr>
                <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">S/n</th>
                <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">Date</th>
                <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">Product sold</th>
                <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">Quantity</th>
                <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">Unit price</th>
                <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">Total value</th>
                <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">Payment status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#efeff3]">
              {salesHistoryLoading && (
                <tr>
                  <td className="p-6 text-center text-[13px] text-[#686868]" colSpan={7}>
                    Loading sales history...
                  </td>
                </tr>
              )}
              {!salesHistoryLoading && salesHistoryError && (
                <tr>
                  <td className="p-6 text-center text-[13px] text-[#D14343]" colSpan={7}>
                    {salesHistoryError}
                  </td>
                </tr>
              )}
              {!salesHistoryLoading &&
                !salesHistoryError &&
                salesRowsFiltered.length === 0 && (
                  <tr>
                    <td className="p-6 text-center text-[13px] text-[#686868]" colSpan={7}>
                      {salesHistoryRows.length === 0 ? (
                        'No sales history found.'
                      ) : (
                        'No rows match the selected filter.'
                      )}
                    </td>
                  </tr>
                )}
              {!salesHistoryLoading &&
                !salesHistoryError &&
                salesRowsFiltered.map((row, index) => {
                  const dateRaw = getSalesRowRawDate(row);
                  const totalNum = getTotalValueNumber(row);
                  const unitNum = getDisplayUnitPriceNumber(row);
                  const bucket = getPaymentFilterBucket(row);
                  const statusLabel = getPaymentStatusLabel(row);
                  const pillClass = paymentStatusPillClass(bucket);
                  return (
                    <tr key={row.id}>
                      <td className="px-4 py-3 text-[13px] text-[#1e1e1e]">{index + 1}</td>
                      <td className="px-4 py-3 text-[13px] text-[#686868]">
                        {formatSalesTableDate(dateRaw)}
                      </td>
                      <td className="px-4 py-3 text-[13px] text-[#1e1e1e] font-medium">
                        {getDisplayProductSold(row)}
                      </td>
                      <td className="px-4 py-3 text-[13px] text-[#686868]">
                        {typeof row.quantity === 'number'
                          ? `${row.quantity.toLocaleString('en-NG')} Units`
                          : 'N/A'}
                      </td>
                      <td className="px-4 py-3 text-[13px] text-[#686868]">
                        {typeof unitNum === 'number' ? nairaFormatter.format(unitNum) : 'N/A'}
                      </td>
                      <td className="px-4 py-3 text-[13px] text-[#686868]">
                        {typeof totalNum === 'number' ? nairaFormatter.format(totalNum) : 'N/A'}
                      </td>
                      <td className="px-4 py-3 text-[13px]">
                        <span
                          className={`inline-flex rounded-full px-3 py-1 text-[12px] font-medium ${pillClass}`}
                        >
                          {statusLabel}
                        </span>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default OrganizationFarmerSalesHistoryTab;
