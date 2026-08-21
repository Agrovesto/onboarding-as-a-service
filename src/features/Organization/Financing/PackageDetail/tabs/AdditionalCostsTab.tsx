import { useState } from 'react';

import DefineAdditionalCostModal from '../components/DefineAdditionalCostModal';

import { formatInputFinancingCurrency } from '@/features/shared/InputFinancing/utils/inputFinancingHelpers';
import type { GetPackagesDetailsResponse } from '@/services/organization/input-financing/inputfinancing.service.types';

type AdditionalCostsRow = GetPackagesDetailsResponse['data']['additionalCosts'][number];

export interface AdditionalCostsTabProps {
  packageId: number;
  /** Additional costs from package detail */
  additionalCosts: AdditionalCostsRow[];
  /** Called after add to refresh detail */
  onRefresh: () => void;
}

const addButtonClass =
  'inline-flex items-center rounded-[12px] border border-[#e4e4e6] bg-white px-4 py-2 text-[13px] font-medium text-[#686868] hover:bg-[#fafafa]';

/**
 * Additional Costs tab showing a summary of package costs (not a table).
 */
const AdditionalCostsTab: React.FC<AdditionalCostsTabProps> = ({
  packageId,
  additionalCosts,
  onRefresh,
}) => {
  const [isAddOpen, setIsAddOpen] = useState<boolean>(false);
  const rows = Array.isArray(additionalCosts) ? additionalCosts : [];

  return (
    <div className="p-4">
      <div className="rounded-[12px] border border-[#efeff3] bg-white">
        <div className="rounded-t-[12px]  flex items-center justify-between border-b border-[#efeff3] px-[24px] py-2 bg-[#F8F8F8]">
          <span className="text-[14px] font-medium text-[#686868]">Summary</span>
          <button type="button" onClick={() => setIsAddOpen(true)} className={addButtonClass}>
            Add Additional Cost
          </button>
        </div>

        <div className="px-[24px] py-6">
          {rows.length === 0 ? (
            <p className="text-[13px] text-[#686868]">No additional costs found.</p>
          ) : (
            <div className="flex flex-wrap gap-x-12 gap-y-6">
              {rows.map((row) => (
                <div key={row.id} className="min-w-[120px]">
                  <p className="mb-1 text-[13px] text-[#686868]">{row.name}</p>
                  <p className="text-[18px] font-semibold text-[#1e1e1e]">
                    {formatInputFinancingCurrency(row.amount)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <DefineAdditionalCostModal
        isOpen={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        packageId={packageId}
        costRow={null}
        onSuccess={onRefresh}
      />
    </div>
  );
};

export default AdditionalCostsTab;
