import { Plus, RefreshCw, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import toast from 'react-hot-toast';

import DefineAdditionalCostModal from '../components/DefineAdditionalCostModal';

import TablePagination from '@/components/common/TablePagination';
import ConfirmDeleteModal from '@/components/ui/ConfirmDeleteModal';
import { formatInputFinancingCurrency } from '@/features/shared/InputFinancing/utils/inputFinancingHelpers';
import { useAppSelector } from '@/hooks';
import { removeInputFromPackage } from '@/services/organization/input-financing/inputfinancing.service';
import type { GetPackagesDetailsResponse } from '@/services/organization/input-financing/inputfinancing.service.types';
import { selectBusinessCode } from '@/states/slices/businessReducer';

type AdditionalCostsRow = GetPackagesDetailsResponse['data']['additionalCosts'][number];

export interface AdditionalCostsTabProps {
  packageId: number;
  /** Package inputs from detail response */
  additionalCosts: AdditionalCostsRow[];
  /** Called after edit/remove to refresh detail */
  onRefresh: () => void;
}

/**
 * Package Inputs tab listing inputs with edit and remove actions.
 */
const AdditionalCostsTab: React.FC<AdditionalCostsTabProps> = ({
  packageId,
  additionalCosts,
  onRefresh,
}) => {
  const businessCode = useAppSelector(selectBusinessCode);
  const [pageNumber, setPageNumber] = useState<number>(1);
  const [isAddOpen, setIsAddOpen] = useState<boolean>(false);
  const [editTarget, setEditTarget] = useState<AdditionalCostsRow | null>(null);
  const [removeTarget, setRemoveTarget] = useState<AdditionalCostsRow | null>(null);
  const [isRemoving, setIsRemoving] = useState<boolean>(false);
  const pageSize = 10;

  const totalPages = useMemo(
    () => Math.max(1, Math.ceil(additionalCosts.length / pageSize)),
    [additionalCosts.length],
  );

  const paginatedInputs = useMemo(
    () => additionalCosts.slice((pageNumber - 1) * pageSize, pageNumber * pageSize),
    [additionalCosts, pageNumber],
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
        removeTarget.id,
      );
      if (!response.succeeded) {
        toast.error(response.message || 'Failed to remove package input.');
        return;
      }
      toast.success(response.message || 'Package additional cost removed.');
      setRemoveTarget(null);
      onRefresh();
    } catch (error) {
      console.error('Failed to remove package additional cost', error);
      toast.error('Failed to remove package additional cost.');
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
          Add Additional Cost
        </button>
      </div>

      <div className="overflow-x-auto rounded-[12px] border border-[#efeff3]">
        <table className="min-w-full">
          <thead className="bg-[#fafafa]">
            <tr>
              <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">S/n</th>
              <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">Name</th>
              <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">Amount</th>
              <th className="px-4 py-3 text-center text-[12px] font-medium text-[#686868]">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#efeff3]">
            {paginatedInputs.length === 0 && (
              <tr>
                <td className="p-6 text-center text-[13px] text-[#686868]" colSpan={7}>
                  No package additional costs found.
                </td>
              </tr>
            )}
            {paginatedInputs.map((row, index) => (
              <tr key={row.id} className="hover:bg-[#fafafa]">
                <td className="px-4 py-3 text-[13px] text-[#686868]">
                  {(pageNumber - 1) * pageSize + index + 1}
                </td>
                <td className="px-4 py-3 text-[13px] text-[#686868]">{row.name}</td>
                <td className="px-4 py-3 text-[13px] text-[#686868]">
                  {formatInputFinancingCurrency(row.amount)}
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

      <DefineAdditionalCostModal
        isOpen={isAddOpen || editTarget != null}
        onClose={() => {
          setIsAddOpen(false);
          setEditTarget(null);
        }}
        packageId={packageId}
        costRow={editTarget}
        onSuccess={onRefresh}
      />

      <ConfirmDeleteModal
        isOpen={removeTarget != null}
        title="Remove package additional cost"
        description="Are you sure you want to remove this additional cost from the package?"
        confirmText="Remove"
        isSubmitting={isRemoving}
        onCancel={() => setRemoveTarget(null)}
        onConfirm={() => void handleConfirmRemove()}
      />
    </div>
  );
};

export default AdditionalCostsTab;
