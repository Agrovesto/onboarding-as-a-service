import { SquarePen } from 'lucide-react';

import type { CreatePackageFormState } from '../createPackageTypes';
import {
  getSelectOptionLabel,
  REPAYMENT_MODEL_OPTIONS,
  RISK_CATEGORY_OPTIONS,
  SUBSCRIPTION_TYPE_OPTIONS,
} from '../data/packageSelectOptions';

export interface StepReviewProps {
  form: CreatePackageFormState;
  onEdit: () => void;
}

/**
 * Review step — summary of configured package before activation.
 */
const StepReview: React.FC<StepReviewProps> = ({ form, onEdit }) => {
  const inputTypesLabel =
    form.structure === 'monetary'
      ? 'Monetary'
      : form.inputItems.map((item) => item.productName).join(', ') || '—';

  const financialTermsLabel = getSelectOptionLabel(
    REPAYMENT_MODEL_OPTIONS,
    form.repaymentModel,
  );

  const riskCategoryLabel = getSelectOptionLabel(RISK_CATEGORY_OPTIONS, form.riskCategory);

  const subscriptionTypeLabel = getSelectOptionLabel(
    SUBSCRIPTION_TYPE_OPTIONS,
    form.subScriptionType,
  );

  return (
    <div className="space-y-4">
      <div className="rounded-[12px] border border-[#efeff3] bg-white p-4">
        <div className="mb-4 flex items-center justify-between">
          <h4 className="text-[14px] font-semibold text-[#1e1e1e]">Summary</h4>
          <button
            type="button"
            onClick={onEdit}
            className="text-[#059669] hover:text-[#047857]"
            aria-label="Edit package configuration"
          >
            <SquarePen className="h-4 w-4" />
          </button>
        </div>
        <div className="space-y-3 text-[13px]">
          <div className="flex items-center justify-between gap-4">
            <span className="text-[#686868]">Input types</span>
            <span className="text-right text-[#1e1e1e]">{inputTypesLabel}</span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-[#686868]">Financial terms</span>
            <span className="text-right text-[#1e1e1e]">{financialTermsLabel}</span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-[#686868]">Risk category</span>
            <span className="text-right text-[#1e1e1e]">{riskCategoryLabel}</span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-[#686868]">Subscription type</span>
            <span className="text-right text-[#1e1e1e]">{subscriptionTypeLabel}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StepReview;
