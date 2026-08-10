import moment from 'moment';
import type { ReactNode } from 'react';
import { useCallback, useEffect, useState } from 'react';

import {
  Active_Loans_Icon,
  Outstanding_Balance_Icon,
  Total_Loan_Issued_Icon,
  Total_Loan_Repaid_Icon,
} from '@/components/iconSvgs';
import TablePagination from '@/components/ui/TablePagination';
import { nairaFormatter } from '@/features/Organization/FarmersManagement/organizationFarmerFormatters';
import {
  getOrganizationFarmerFinancePaymentHistory,
  getOrganizationFarmerFinancePaymentOverview,
} from '@/services/organization';
import type {
  GetOrganizationFarmerFinancePaymentHistoryResponse,
  GetOrganizationFarmerFinancePaymentOverviewResponse,
} from '@/services/organization/type';
import { getApiErrorMessage } from '@/utils/getApiErrorMessage';

const FINANCE_PAYMENT_PAGE_SIZE = 10;
const OVERVIEW_FALLBACK_ERROR = 'Unable to load repayment overview.';
const HISTORY_FALLBACK_ERROR = 'Unable to load repayment records.';

const formatPaymentDate = (dateString: string | undefined): string => {
  if (!dateString) return 'N/A';
  return moment(dateString).format('D MMM, YYYY');
};

interface OrganizationFarmerFinancePaymentTabProps {
  farmerUserId: string;
  businessCode: string | null;
}

const OrganizationFarmerFinancePaymentTab = ({
  farmerUserId,
  businessCode,
}: OrganizationFarmerFinancePaymentTabProps) => {
  const [overview, setOverview] = useState<
    GetOrganizationFarmerFinancePaymentOverviewResponse['data'] | null
  >(null);
  const [overviewError, setOverviewError] = useState<string | null>(null);
  const [rows, setRows] = useState<GetOrganizationFarmerFinancePaymentHistoryResponse['data']>([]);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [paymentPage, setPaymentPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(FINANCE_PAYMENT_PAGE_SIZE);

  const loadOverviewAndPayments = useCallback(async (): Promise<void> => {
    if (!farmerUserId || !businessCode) {
      setLoading(false);
      setOverview(null);
      setRows([]);
      setOverviewError(null);
      setHistoryError(null);
      return;
    }

    setLoading(true);
    setOverviewError(null);
    setHistoryError(null);
    try {
      // Use allSettled so one failing request still surfaces the other response/error.
      const [overviewResult, historyResult] = await Promise.allSettled([
        getOrganizationFarmerFinancePaymentOverview({
          farmerUserId,
          businessCode,
        }),
        getOrganizationFarmerFinancePaymentHistory({
          farmerUserId,
          businessCode,
          pageNumber: paymentPage,
          pageSize: FINANCE_PAYMENT_PAGE_SIZE,
        }),
      ]);

      if (overviewResult.status === 'fulfilled') {
        const overviewResponse = overviewResult.value;
        if (!overviewResponse.succeeded) {
          setOverview(null);
          setOverviewError(overviewResponse.message || OVERVIEW_FALLBACK_ERROR);
        } else {
          setOverview(overviewResponse.data);
        }
      } else {
        console.error('Finance payment overview fetch failed', overviewResult.reason);
        setOverview(null);
        setOverviewError(getApiErrorMessage(overviewResult.reason, OVERVIEW_FALLBACK_ERROR));
      }

      if (historyResult.status === 'fulfilled') {
        const historyResponse = historyResult.value;
        if (!historyResponse.succeeded) {
          setRows([]);
          setHistoryError(historyResponse.message || HISTORY_FALLBACK_ERROR);
          setTotalPages(1);
        } else {
          setRows(Array.isArray(historyResponse.data) ? historyResponse.data : []);
          setTotalPages(
            typeof historyResponse.totalPages === 'number' && historyResponse.totalPages > 0
              ? historyResponse.totalPages
              : 1,
          );
          if (typeof historyResponse.pageSize === 'number' && historyResponse.pageSize > 0) {
            setPageSize(historyResponse.pageSize);
          }
        }
      } else {
        console.error('Finance payment history fetch failed', historyResult.reason);
        setRows([]);
        setHistoryError(getApiErrorMessage(historyResult.reason, HISTORY_FALLBACK_ERROR));
        setTotalPages(1);
      }
    } catch (error) {
      console.error('Finance payment tab fetch failed', error);
      setOverview(null);
      setRows([]);
      setOverviewError(getApiErrorMessage(error, OVERVIEW_FALLBACK_ERROR));
      setHistoryError(getApiErrorMessage(error, HISTORY_FALLBACK_ERROR));
    } finally {
      setLoading(false);
    }
  }, [businessCode, farmerUserId, paymentPage]);

  useEffect(() => {
    void loadOverviewAndPayments();
  }, [loadOverviewAndPayments]);

  const renderOverviewMetric = (
    label: string,
    icon: ReactNode,
    renderValue: () => ReactNode,
  ): React.ReactElement => (
    <div className="flex flex-col gap-4 rounded-[12px] border border-[#efeff3] bg-white p-4">
      <div>{icon}</div>
      <div>
        <p className="text-[13px] text-[#686868]">{label}</p>
        {loading ? (
          <p className="mt-1 h-6 w-6 animate-spin rounded-full border-2 border-[#686868] border-dashed" />
        ) : (
          <div className="mt-1 text-[20px] font-semibold leading-[120%] text-[#212121]">
            {renderValue()}
          </div>
        )}
      </div>
    </div>
  );

  if (!businessCode) {
    return (
      <div className="mx-4 mb-8 rounded-[16px] border border-[#e4e4e6] bg-white p-6">
        <p className="text-center text-[13px] text-[#686868]">
          Finance payment requires a business code. Select an organization context and try again.
        </p>
      </div>
    );
  }

  return (
    <div className=" mb-8 overflow-hidden">
      <div className="space-y-4 p-4">
        {!loading && overviewError && (
          <p className="text-[12px] text-[#D14343]">{overviewError}</p>
        )}

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          {renderOverviewMetric(
            'Total Expected',
            <Total_Loan_Issued_Icon />,
            () =>
              overview ? nairaFormatter.format(overview.totalExpectedRepaymentValue) : '—',
          )}
          {renderOverviewMetric(
            'Total Paid',
            <Total_Loan_Repaid_Icon />,
            () => (overview ? nairaFormatter.format(overview.totalPaid) : '—'),
          )}
          {renderOverviewMetric(
            'Total Outstanding',
            <Outstanding_Balance_Icon />,
            () => (overview ? nairaFormatter.format(overview.totalOutstanding) : '—'),
          )}
          <div className="flex flex-col gap-4 rounded-[12px] border border-[#efeff3] bg-white p-4">
            <div>
              <Active_Loans_Icon />
            </div>
            <div>
              <p className="text-[13px] text-[#686868]">Repayment Percentage</p>
              {loading && (
                <p className="mt-1 h-6 w-6 animate-spin rounded-full border-2 border-[#686868] border-dashed" />
              )}
              {!loading && overview && (
                <div className="mt-2 flex items-center gap-2">
                  <div className="h-[8px] flex-1 overflow-hidden rounded-full bg-[#E4E4E6]">
                    <div
                      className="h-full rounded-full bg-[#059669]"
                      style={{
                        width: `${Math.max(0, Math.min(100, overview.repaymentPercentage))}%`,
                      }}
                    />
                  </div>
                  <p className="text-[20px] font-semibold leading-[120%] text-[#212121]">
                    {`${Math.round(overview.repaymentPercentage)}%`}
                  </p>
                </div>
              )}
              {!loading && !overview && (
                <p className="mt-1 text-[20px] font-semibold leading-[120%] text-[#212121]">—</p>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="border-y border-[#efeff3] mb-4">
        <p className="px-4 py-3 text-[15px] font-medium text-[#686868]">Repayment Table</p>
      </div>

      <div className="px-4 pb-4">
        <div className="overflow-x-auto rounded-[12px] border border-[#efeff3]">
          <table className="min-w-full">
            <thead className="bg-[#fafafa]">
              <tr>
                <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">S/n</th>
                <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">Date</th>
                <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">Loan</th>
                <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">Amount Paid</th>
                <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">Method</th>
                <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">Balance Remaining</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#efeff3]">
              {loading && (
                <tr>
                  <td className="p-6 text-center text-[13px] text-[#686868]" colSpan={6}>
                    Loading repayment records...
                  </td>
                </tr>
              )}

              {!loading && historyError && (
                <tr>
                  <td className="p-6 text-center text-[13px] text-[#D14343]" colSpan={6}>
                    {historyError}
                  </td>
                </tr>
              )}

              {!loading && !historyError && rows.length === 0 && (
                <tr>
                  <td className="p-6 text-center text-[13px] text-[#686868]" colSpan={6}>
                    No repayment records found.
                  </td>
                </tr>
              )}

              {!loading &&
                !historyError &&
                rows.map((row, index) => (
                  <tr
                    key={`${row.date}-${row.loanAmount}-${row.amountPaid}-${row.methodOfPayment}-${row.balanceRemaining}`}
                    className="hover:bg-[#fcfcfc]"
                  >
                    <td className="px-4 py-3 text-[13px] text-[#1e1e1e]">
                      {(paymentPage - 1) * pageSize + index + 1}
                    </td>
                    <td className="px-4 py-3 text-[13px] text-[#1e1e1e]">{formatPaymentDate(row.date)}</td>
                    <td className="px-4 py-3 text-[13px] text-[#1e1e1e]">
                      {nairaFormatter.format(row.loanAmount)}
                    </td>
                    <td className="px-4 py-3 text-[13px] text-[#1e1e1e]">
                      {nairaFormatter.format(row.amountPaid)}
                    </td>
                    <td className="px-4 py-3 text-[13px] text-[#1e1e1e]">
                      {row.methodOfPayment || 'N/A'}
                    </td>
                    <td className="px-4 py-3 text-[13px] text-[#1e1e1e]">
                      {nairaFormatter.format(row.balanceRemaining)}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>

        <TablePagination
          pageNumber={paymentPage}
          totalPages={totalPages}
          onPageChange={setPaymentPage}
          variant="numbered"
          showEllipsis
          disabled={loading}
          className="mt-4 mb-10"
        />
      </div>
    </div>
  );
};

export default OrganizationFarmerFinancePaymentTab;
