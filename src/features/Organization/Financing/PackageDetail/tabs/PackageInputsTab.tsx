import { Plus, RefreshCw, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';

import DefineInputStructureModal from '../components/DefineInputStructureModal';

import AppTable, { type AppTableColumn } from '@/components/ui/AppTable';
import ConfirmDeleteModal from '@/components/ui/ConfirmDeleteModal';
import { formatInputFinancingCurrency } from '@/features/shared/InputFinancing/utils/inputFinancingHelpers';
import { useAppSelector } from '@/hooks';
import { getProducts } from '@/services/organization';
import { removeInputFromPackage } from '@/services/organization/input-financing/inputfinancing.service';
import type { GetPackagesDetailsResponse } from '@/services/organization/input-financing/inputfinancing.service.types';
import type { GetProductsResponse } from '@/services/organization/type';
import { selectBusinessCode } from '@/states/slices/businessReducer';
import { getApiErrorMessage } from '@/utils/getApiErrorMessage';

type PackageInputRow = GetPackagesDetailsResponse['data']['packageInputs'][number];
type ProductRow = GetProductsResponse['data'][number];

export interface PackageInputsTabProps {
  packageId: number;
  /** Package inputs from detail response */
  packageInputs: PackageInputRow[];
  /** Called after edit/remove to refresh detail */
  onRefresh: () => void;
}

const PAGE_SIZE = 10;

/**
 * Package Inputs tab listing inputs with edit and remove actions.
 */
const PackageInputsTab: React.FC<PackageInputsTabProps> = ({
  packageId,
  packageInputs,
  onRefresh,
}) => {
  const businessCode = useAppSelector(selectBusinessCode);
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [pageNumber, setPageNumber] = useState<number>(1);
  const [isAddOpen, setIsAddOpen] = useState<boolean>(false);
  const [editTarget, setEditTarget] = useState<PackageInputRow | null>(null);
  const [removeTarget, setRemoveTarget] = useState<PackageInputRow | null>(null);
  const [isRemoving, setIsRemoving] = useState<boolean>(false);

  const loadProducts = useCallback(async (): Promise<void> => {
    if (!businessCode) return;
    try {
      const response = await getProducts({ businessCode });
      if (response.succeeded && Array.isArray(response.data)) {
        setProducts(response.data);
      }
    } catch (error) {
      console.error('Failed to load products for package inputs', error);
    }
  }, [businessCode]);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  const productNameById = useMemo((): Record<number, string> => {
    return products.reduce<Record<number, string>>((acc, product) => {
      acc[product.id] = product.productName;
      return acc;
    }, {});
  }, [products]);

  const totalPages = useMemo(
    () => Math.max(1, Math.ceil(packageInputs.length / PAGE_SIZE)),
    [packageInputs.length],
  );

  const paginatedInputs = useMemo(
    () => packageInputs.slice((pageNumber - 1) * PAGE_SIZE, pageNumber * PAGE_SIZE),
    [packageInputs, pageNumber],
  );

  const handlePageChange = (nextPage: number): void => {
    if (nextPage < 1 || nextPage > totalPages) return;
    setPageNumber(nextPage);
  };

  const handleConfirmRemove = async (): Promise<void> => {
    if (!businessCode || removeTarget == null) return;
    setIsRemoving(true);
    try {
      const response = await removeInputFromPackage(
        { businessCode },
        packageId,
        removeTarget.inputId,
      );
      if (!response.succeeded) {
        toast.error(response.message || 'Failed to remove package input.');
        return;
      }
      toast.success(response.message || 'Package input removed.');
      setRemoveTarget(null);
      onRefresh();
    } catch (error) {
      console.error('Failed to remove package input', error);
      toast.error(getApiErrorMessage(error, 'Failed to remove package input.'));
    } finally {
      setIsRemoving(false);
    }
  };

  const columns = useMemo((): AppTableColumn<PackageInputRow>[] => {
    return [
      {
        key: 'inputType',
        header: 'Input Type',
        render: (row) => row.inputType,
      },

      {
        key: 'quantity',
        header: 'Quantity',
        render: (row) => row.quantity,
      },
      {
        key: 'unitCost',
        header: 'Unit Cost',
        render: (row) => formatInputFinancingCurrency(row.unitCost),
      },
      {
        key: 'totalCost',
        header: 'Total Cost',
        render: (row) => formatInputFinancingCurrency(row.totalCost),
      },
      {
        key: 'actions',
        header: 'Actions',
        headerClassName: 'text-center',
        cellClassName: 'text-center',
        render: (row) => (
          <div className="flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => setRemoveTarget(row)}
              className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#e8e8e8] bg-white px-3 py-1.5 text-[13px] font-medium text-[#FF383C] hover:bg-[#fef2f2]"
            >
              <Trash2 className="h-4 w-4" />
              Remove
            </button>
            <button
              type="button"
              onClick={() => setEditTarget(row)}
              className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#e8e8e8] bg-white px-3 py-1.5 text-[13px] font-medium text-[#686868] hover:bg-[#f6f6f6]"
            >
              <RefreshCw className="h-4 w-4" />
              Change
            </button>
          </div>
        ),
      },
    ];
  }, [productNameById]);

  return (
    <div className="p-4">
      <div className="mb-4 flex items-center justify-end">
        <button
          type="button"
          onClick={() => setIsAddOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-[12px] border border-[#e8e8e8] bg-white px-4 py-2.5 text-[13px] font-medium text-[#686868] hover:bg-[#f6f6f6]"
        >

          Add Product Input
        </button>
      </div>

      <div className="overflow-x-auto">
        <AppTable<PackageInputRow>
          columns={columns}
          data={paginatedInputs}
          rowKey={(row) => row.inputId}
          emptyMessage="No package inputs found."
          showSerialNumber
          serialNumberOffset={(pageNumber - 1) * PAGE_SIZE}
          pagination={{
            pageNumber,
            totalPages,
            onPageChange: handlePageChange,
          }}
        />
      </div>

      <DefineInputStructureModal
        isOpen={isAddOpen || editTarget != null}
        onClose={() => {
          setIsAddOpen(false);
          setEditTarget(null);
        }}
        packageId={packageId}
        inputRow={editTarget}
        onSuccess={onRefresh}
      />

      <ConfirmDeleteModal
        isOpen={removeTarget != null}
        title="Remove package input"
        description="Are you sure you want to remove this input from the package?"
        confirmText="Remove"
        isSubmitting={isRemoving}
        onCancel={() => setRemoveTarget(null)}
        onConfirm={() => void handleConfirmRemove()}
      />
    </div>
  );
};

export default PackageInputsTab;
