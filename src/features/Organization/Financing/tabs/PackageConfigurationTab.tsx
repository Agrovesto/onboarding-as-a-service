import { Plus } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import TableRowActionMenu from '../components/TableRowActionMenu';
import CreatePackageDrawer from '../CreatePackage/CreatePackageDrawer';

import StatusBadge from '@/components/common/StatusBadge';
import TablePagination from '@/components/common/TablePagination';
import { useAppSelector } from '@/hooks';
import { getInputPackages } from '@/services/organization/input-financing/inputfinancing.service';
import type { GetPackagesResponse } from '@/services/organization/input-financing/inputfinancing.service.types';
import { selectBusinessCode } from '@/states/slices/businessReducer';

type PackageRow = GetPackagesResponse['data'][number];

const nairaFormatter: Intl.NumberFormat = new Intl.NumberFormat('en-NG', {
  style: 'currency',
  currency: 'NGN',
  maximumFractionDigits: 0,
});

const numberFormatter: Intl.NumberFormat = new Intl.NumberFormat('en-NG');

/**
 * Formats commitment value as currency or percentage depending on magnitude.
 *
 * @param value - Commitment amount from API
 * @param totalValue - Total financing value for percentage calculation
 * @returns Formatted commitment string
 */
const formatCommitment = (value: number, totalValue: number): string => {
  if (totalValue > 0 && value > 0 && value <= 100) {
    return `${value}%`;
  }
  return nairaFormatter.format(value);
};

/**
 * Package Configuration tab — lists financing packages from the real API.
 */
const PackageConfigurationTab: React.FC = () => {
  const navigate = useNavigate();
  const businessCode = useAppSelector(selectBusinessCode);
  const [packages, setPackages] = useState<PackageRow[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [pageNumber, setPageNumber] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [isCreateOpen, setIsCreateOpen] = useState<boolean>(false);
  const [editPackageId, setEditPackageId] = useState<number | null>(null);
  const pageSize = 10;

  const fetchPackages = useCallback(async (): Promise<void> => {
    if (!businessCode) return;
    setLoading(true);
    setError(null);
    try {
      const response = await getInputPackages({
        businessCode,
        pageNumber,
        pageSize,
      });
      if (!response.succeeded) {
        setError(response.message || 'Unable to load financing packages.');
        setPackages([]);
        setTotalPages(1);
        return;
      }
      const rows = Array.isArray(response.data) ? response.data : [];
      setPackages(rows);
      setTotalPages(
        typeof response.totalPages === 'number' && response.totalPages > 0
          ? response.totalPages
          : Math.max(1, Math.ceil((response.count ?? rows.length) / pageSize)),
      );
    } catch (fetchError) {
      console.error('Failed to fetch input financing packages', fetchError);
      setError('Unable to load financing packages.');
      setPackages([]);
      setTotalPages(1);
    } finally {
      setLoading(false);
    }
  }, [businessCode, pageNumber, pageSize]);

  useEffect(() => {
    void fetchPackages();
  }, [fetchPackages]);

  const handlePageChange = (nextPage: number): void => {
    if (nextPage < 1 || nextPage > totalPages) return;
    setPageNumber(nextPage);
  };

  const openPackageDetail = (id: number): void => {
    void navigate(`/organization/input-financing/package/${id}`);
  };

  return (
    <div className="bg-white">
      <div className="flex flex-col gap-4 p-4 lg:flex-row lg:items-center lg:justify-between">
        <p className="text-[16px] font-medium text-[#686868]">
          Create structured financing packages that define input types, equity requirements, and
          repayment terms.
        </p>
        <button
          type="button"
          onClick={() => {
            setEditPackageId(null);
            setIsCreateOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-[14px] border border-[#059669] bg-[#059669] px-4 py-2 text-[14px] text-white shadow-[0px_1px_2px_0px_rgba(12,156,111,0.48)] hover:bg-[#047857]"
        >
          <Plus className="h-4 w-4" />
          Create Financing Package
        </button>
      </div>

      <div className="p-4">
        <div className="overflow-x-auto rounded-[12px] border border-[#efeff3]">
          <table className="min-w-full">
            <thead className="bg-[#fafafa]">
              <tr>
                <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">S/n</th>
                <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">
                  Package Name
                </th>
                <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">
                  Category
                </th>
                <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">
                  Target
                </th>
                <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">
                  Total Value
                </th>
                <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">
                  Commitment
                </th>
                <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">
                  Repayment Model
                </th>
                <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">
                  Risk
                </th>
                <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">
                  Subscribers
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
                    Loading financing packages...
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
              {!loading && !error && packages.length === 0 && (
                <tr>
                  <td className="p-6 text-center text-[13px] text-[#686868]" colSpan={11}>
                    No financing packages found.
                  </td>
                </tr>
              )}
              {!loading &&
                !error &&
                packages.map((row, index) => (
                  <tr key={row.id} className="hover:bg-[#fafafa]">
                    <td className="px-4 py-3 text-[13px] text-[#686868]">
                      {(pageNumber - 1) * pageSize + index + 1}
                    </td>
                    <td className="max-w-[140px] truncate px-4 py-3 text-[13px] text-[#1e1e1e]">
                      {row.name}
                    </td>
                    <td className="px-4 py-3 text-[13px] text-[#686868]">{row.financingCategory}</td>
                    <td className="px-4 py-3 text-[13px] text-[#686868]">{row.inputTarget}</td>
                    <td className="px-4 py-3 text-[13px] text-[#686868]">
                      {nairaFormatter.format(row.totalFinancingValue)}
                    </td>
                    <td className="px-4 py-3 text-[13px] text-[#686868]">
                      {formatCommitment(row.commitmentValue, row.totalFinancingValue)}
                    </td>
                    <td className="px-4 py-3 text-[13px] text-[#686868]">{row.repaymentModel}</td>
                    <td className="px-4 py-3 text-[13px] text-[#686868]">{row.riskCategory}</td>
                    <td className="px-4 py-3 text-[13px] text-[#686868]">
                      {numberFormatter.format(row.subscribers)}
                    </td>
                    <td className="px-4 py-3 text-[13px]">
                      <StatusBadge
                        label={row.isActive ? 'Active' : 'Inactive'}
                        tone={row.isActive ? 'active' : 'inactive'}
                      />
                    </td>
                    <td className="px-4 py-3 text-[13px]">
                      <TableRowActionMenu
                        onView={() => openPackageDetail(row.id)}
                        onEdit={() => setEditPackageId(row.id)}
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

      <CreatePackageDrawer
        isOpen={isCreateOpen || editPackageId != null}
        mode={editPackageId != null ? 'edit' : 'create'}
        packageId={editPackageId ?? undefined}
        onClose={() => {
          setIsCreateOpen(false);
          setEditPackageId(null);
        }}
        onSuccess={() => {
          void fetchPackages();
        }}
      />
    </div>
  );
};

export default PackageConfigurationTab;
