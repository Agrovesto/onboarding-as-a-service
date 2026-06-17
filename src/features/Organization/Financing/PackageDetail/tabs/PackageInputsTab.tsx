import { Plus, RefreshCw, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';

import DefineInputStructureModal from '../components/DefineInputStructureModal';

import TablePagination from '@/components/common/TablePagination';
import ConfirmDeleteModal from '@/components/ui/ConfirmDeleteModal';
import { formatInputFinancingCurrency } from '@/features/Organization/Financing/utils/inputFinancingHelpers';
import { useAppSelector } from '@/hooks';
import { getProducts } from '@/services/organization';
import { removeInputFromPackage } from '@/services/organization/input-financing/inputfinancing.service';
import type { GetPackagesDetailsResponse } from '@/services/organization/input-financing/inputfinancing.service.types';
import type { GetProductsResponse } from '@/services/organization/type';
import { selectBusinessCode } from '@/states/slices/businessReducer';

type PackageInputRow = GetPackagesDetailsResponse['data']['packageInputs'][number];
type ProductRow = GetProductsResponse['data'][number];

export interface PackageInputsTabProps {
  packageId: number;
  /** Package inputs from detail response */
  packageInputs: PackageInputRow[];
  /** Called after edit/remove to refresh detail */
  onRefresh: () => void;
}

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
  const pageSize = 10;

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
    () => Math.max(1, Math.ceil(packageInputs.length / pageSize)),
    [packageInputs.length],
  );

  const paginatedInputs = useMemo(
    () => packageInputs.slice((pageNumber - 1) * pageSize, pageNumber * pageSize),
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
      toast.error('Failed to remove package input.');
    } finally {
      setIsRemoving(false);
    }
  };

  return (
    <div className="p-4">
      <div className="mb-4 flex items-center justify-end">
        <button
          type="button"
          onClick={() => setIsAddOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-[12px] border border-[#059669] bg-[#059669] px-4 py-2.5 text-[13px] font-medium text-white hover:bg-[#047857]"
        >
          <Plus className="h-4 w-4" />
          Add Input
        </button>
      </div>

      <div className="overflow-x-auto rounded-[12px] border border-[#efeff3]">
        <table className="min-w-full">
          <thead className="bg-[#fafafa]">
            <tr>
              <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">S/n</th>
              <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">
                Input Type
              </th>
              <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">Input</th>
              <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">
                Quantity
              </th>
              <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">
                Unit Cost
              </th>
              <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">
                Total Cost
              </th>
              <th className="px-4 py-3 text-center text-[12px] font-medium text-[#686868]">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#efeff3]">
            {paginatedInputs.length === 0 && (
              <tr>
                <td className="p-6 text-center text-[13px] text-[#686868]" colSpan={7}>
                  No package inputs found.
                </td>
              </tr>
            )}
            {paginatedInputs.map((row, index) => (
              <tr key={row.inputId} className="hover:bg-[#fafafa]">
                <td className="px-4 py-3 text-[13px] text-[#686868]">
                  {(pageNumber - 1) * pageSize + index + 1}
                </td>
                <td className="px-4 py-3 text-[13px] text-[#686868]">{row.inputType}</td>
                <td className="max-w-[160px] truncate px-4 py-3 text-[13px] text-[#1e1e1e]">
                  {productNameById[row.organizationProductId] ?? `Product #${row.organizationProductId}`}
                </td>
                <td className="px-4 py-3 text-[13px] text-[#686868]">{row.quantity}</td>
                <td className="px-4 py-3 text-[13px] text-[#686868]">
                  {formatInputFinancingCurrency(row.unitCost)}
                </td>
                <td className="px-4 py-3 text-[13px] text-[#686868]">
                  {formatInputFinancingCurrency(row.totalCost)}
                </td>
                <td className="px-4 py-3 text-[13px]">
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
