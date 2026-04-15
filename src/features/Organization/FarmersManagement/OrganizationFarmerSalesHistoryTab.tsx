import { Menu, Transition } from '@headlessui/react';
import { Banknote, ChevronDown, Download, Filter, ShoppingBag, UserRound } from 'lucide-react';
import moment from 'moment';
import type { ReactNode } from 'react';
import { Fragment, useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';

import { Average_Sale_Value_Icon, Revenue_Icon, Volume_Sold_Icon } from '@/assets/images';
import { nairaFormatter } from '@/features/Organization/FarmersManagement/organizationFarmerFormatters';
import {
  getOrganizationFarmerSalesHistory,
  getOrganizationFarmerSalesOverview,
} from '@/services/organization';
import type {
  GetOrganizationFarmerSalesOverviewResponse,
  OrganizationFarmerSalesHistoryItem,
} from '@/services/organization/type';

const formatSalesTableDate = (dateString: string | undefined): string => {
  if (!dateString) return 'N/A';
  return moment(dateString).format('D MMM, YYYY');
};

const getSalesRowRawDate = (row: OrganizationFarmerSalesHistoryItem): string | undefined =>
  row.timeStamp ?? row.transactionDate ?? row.date;

type SalesPaymentFilter = 'all' | 'paid' | 'pending' | 'cancelled';

type SalesPaymentFilterBucket = 'paid' | 'pending' | 'cancelled' | 'other';

const getPaymentFilterBucket = (row: OrganizationFarmerSalesHistoryItem): SalesPaymentFilterBucket => {
  const raw = (row.paymentStatus ?? row.status ?? '').toLowerCase();
  if (raw.includes('cancel')) return 'cancelled';
  if (raw.includes('pending')) return 'pending';
  if (raw.includes('paid')) return 'paid';
  return 'other';
};

const getDisplayProductSold = (row: OrganizationFarmerSalesHistoryItem): string =>
  row.productSold ?? row.inputType ?? row.transactionType ?? 'N/A';

const getTotalValueNumber = (row: OrganizationFarmerSalesHistoryItem): number | undefined => {
  if (typeof row.totalValue === 'number') return row.totalValue;
  if (typeof row.amount === 'number') return row.amount;
  return undefined;
};

const getDisplayUnitPriceNumber = (row: OrganizationFarmerSalesHistoryItem): number | undefined => {
  if (typeof row.unitPrice === 'number') return row.unitPrice;
  const total = getTotalValueNumber(row);
  const qty = row.quantity;
  if (typeof total === 'number' && typeof qty === 'number' && qty !== 0) {
    return total / qty;
  }
  return undefined;
};

const getPaymentStatusLabel = (row: OrganizationFarmerSalesHistoryItem): string =>
  row.paymentStatus ?? row.status ?? 'N/A';

const escapeCsvCell = (value: string): string => {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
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

  const salesRowsFiltered = useMemo(() => {
    if (salesPaymentFilter === 'all') return salesHistoryRows;
    return salesHistoryRows.filter((row) => getPaymentFilterBucket(row) === salesPaymentFilter);
  }, [salesHistoryRows, salesPaymentFilter]);

  const handleExportSalesCsv = useCallback((): void => {
    if (salesRowsFiltered.length === 0) {
      toast.error('No rows to export.');
      return;
    }
    const headers = [
      'S/n',
      'Date',
      'Product Sold',
      'Quantity',
      'Unit Price',
      'Total Value',
      'Payment Status',
    ];
    const lines = salesRowsFiltered.map((row, index) => {
      const dateRaw = getSalesRowRawDate(row);
      const qty =
        typeof row.quantity === 'number'
          ? `${row.quantity.toLocaleString('en-NG')} Units`
          : 'N/A';
      const unit = getDisplayUnitPriceNumber(row);
      const total = getTotalValueNumber(row);
      const cells = [
        String(index + 1),
        formatSalesTableDate(dateRaw),
        getDisplayProductSold(row),
        qty,
        typeof unit === 'number' ? nairaFormatter.format(unit) : 'N/A',
        typeof total === 'number' ? nairaFormatter.format(total) : 'N/A',
        getPaymentStatusLabel(row),
      ];
      return cells.map((c) => escapeCsvCell(c)).join(',');
    });
    const csvContent = [headers.map((h) => escapeCsvCell(h)).join(','), ...lines].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `sales-history-${farmerUserId || 'farmer'}.csv`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
    toast.success('CSV downloaded.');
  }, [salesRowsFiltered, farmerUserId]);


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
          <button
            type="button"
            onClick={handleExportSalesCsv}
            disabled={salesRowsFiltered.length === 0 || salesHistoryLoading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-[12px] bg-[#059669] px-4 py-2 text-[13px] font-medium text-white transition-colors hover:bg-[#047857] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
          >
            <Download className="h-4 w-4" aria-hidden />
            Export CSV
          </button>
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
