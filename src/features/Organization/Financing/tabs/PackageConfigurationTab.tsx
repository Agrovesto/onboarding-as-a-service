import { Plus } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import CreatePackageDrawer from '../CreatePackage/CreatePackageDrawer';

import StatusBadge from '@/components/common/StatusBadge';
import AppTable, { type AppTableColumn } from '@/components/ui/AppTable';
import TableRowActionMenu from '@/features/shared/InputFinancing/components/TableRowActionMenu';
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
          : Math.max(1, Math.ceil((response.count > 0 ? response.count : rows.length) / pageSize)),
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

  const openPackageDetail = useCallback(
    (id: number): void => {
      void navigate(`/organization/input-financing/package/${id}`);
    },
    [navigate],
  );

  const columns = useMemo((): AppTableColumn<PackageRow>[] => [
    {
      key: 'name',
      header: 'Package Name',
      cellClassName: 'max-w-[140px] truncate text-[#1e1e1e]',
      accessor: (row) => row.name,
    },
    {
      key: 'category',
      header: 'Category',
      accessor: (row) => row.financingCategory,
    },
    {
      key: 'target',
      header: 'Target',
      accessor: (row) => row.inputTarget,
    },
    {
      key: 'totalValue',
      header: 'Total Value',
      accessor: (row) => nairaFormatter.format(row.totalFinancingValue),
    },
    {
      key: 'commitment',
      header: 'Commitment',
      accessor: (row) => formatCommitment(row.commitmentValue, row.totalFinancingValue),
    },
    {
      key: 'repaymentModel',
      header: 'Repayment Model',
      accessor: (row) => row.repaymentModel,
    },
    {
      key: 'risk',
      header: 'Risk',
      accessor: (row) => row.riskCategory,
    },
    {
      key: 'subscribers',
      header: 'Subscribers',
      accessor: (row) => numberFormatter.format(row.subscribers),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <StatusBadge
          label={row.isActive ? 'Active' : 'Inactive'}
          tone={row.isActive ? 'active' : 'inactive'}
        />
      ),
    },
    {
      key: 'action',
      header: 'Action',
      render: (row) => (
        <TableRowActionMenu
          onView={() => openPackageDetail(row.id)}
          onEdit={() => setEditPackageId(row.id)}
        />
      ),
    },
  ], [openPackageDetail]);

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

      <div className="overflow-x-auto p-4">
        <AppTable<PackageRow>
          columns={columns}
          data={error ? [] : packages}
          rowKey={(row) => row.id}
          isLoading={loading}
          loadingMessage="Loading financing packages..."
          emptyMessage={
            error ? (
              <span className="text-[#D14343]">{error}</span>
            ) : (
              'No financing packages found.'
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
