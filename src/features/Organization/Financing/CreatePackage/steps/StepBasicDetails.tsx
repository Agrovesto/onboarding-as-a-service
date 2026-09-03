import type { ReactNode } from 'react';

import {
  CUSTOM_CROP_OPTION,
  PRODUCTION_SEASON_OPTIONS,
  SUBSCRIPTION_TYPE_OPTIONS,
  TARGET_CROP_OPTIONS,
  isPredefinedTargetCrop,
} from '../data/packageSelectOptions';

export type FinancingCategoryOption = {
  id: number;
  label: string;
};

export interface StepBasicDetailsProps {
  name: string;
  onNameChange: (value: string) => void;
  inputFinancingCategoryId: number;
  onInputFinancingCategoryIdChange: (id: number) => void;
  categoryOptions: FinancingCategoryOption[];
  categoriesLoading: boolean;
  isCropCategory: boolean;
  /**
   * When true (Livestock / Equipment / Mixed), Package Target is derived from the
   * category name and the free-text field is hidden.
   */
  usesCategoryDerivedInputTarget: boolean;
  subScriptionType: number;
  onSubScriptionTypeChange: (value: number) => void;
  inputTarget: string;
  customInputTarget: string;
  onInputTargetChange: (value: string) => void;
  onCustomInputTargetChange: (value: string) => void;
  inputSeason: string;
  onInputSeasonChange: (value: string) => void;
}

const FIELD_CLASS =
  'w-full rounded-[12px] border border-[#E4E4E6] bg-white px-3 py-2.5 text-[14px] text-[#1e1e1e] outline-none focus:border-transparent focus:ring-2 focus:ring-[#059669]';

/**
 * Resolves the select value for the target crop dropdown.
 *
 * @param inputTarget - Resolved crop value sent to the API
 * @param customInputTarget - Custom crop text when using Custom / Other
 * @returns Dropdown value (predefined crop, custom sentinel, or empty)
 */
function resolveTargetCropSelectValue(
  inputTarget: string,
  customInputTarget: string,
): string {
  if (
    inputTarget === CUSTOM_CROP_OPTION ||
    customInputTarget.trim() !== '' ||
    (inputTarget !== '' && !isPredefinedTargetCrop(inputTarget))
  ) {
    return CUSTOM_CROP_OPTION;
  }
  return inputTarget;
}

/**
 * Step 1 — basic package details (name, category, subscription, crop, season).
 */
const StepBasicDetails: React.FC<StepBasicDetailsProps> = ({
  name,
  onNameChange,
  inputFinancingCategoryId,
  onInputFinancingCategoryIdChange,
  categoryOptions,
  categoriesLoading,
  isCropCategory,
  usesCategoryDerivedInputTarget,
  subScriptionType,
  onSubScriptionTypeChange,
  inputTarget,
  customInputTarget,
  onInputTargetChange,
  onCustomInputTargetChange,
  inputSeason,
  onInputSeasonChange,
}) => {
  const targetCropSelectValue = resolveTargetCropSelectValue(inputTarget, customInputTarget);
  const isCustomCrop = targetCropSelectValue === CUSTOM_CROP_OPTION;

  let packageTargetFields: ReactNode = null;
  if (isCropCategory) {
    packageTargetFields = (
      <>
        <div>
          <label className="mb-1 block text-[13px] text-[#686868]" htmlFor="target-crop">
            Package Target
          </label>
          <select
            id="target-crop"
            value={targetCropSelectValue}
            onChange={(event) => {
              const nextValue = event.target.value;
              if (nextValue === CUSTOM_CROP_OPTION) {
                onInputTargetChange(CUSTOM_CROP_OPTION);
                return;
              }
              onCustomInputTargetChange('');
              onInputTargetChange(nextValue);
            }}
            className={FIELD_CLASS}
          >
            <option value="">Select</option>
            {TARGET_CROP_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        {isCustomCrop ? (
          <div>
            <label
              className="mb-1 block text-[13px] text-[#686868]"
              htmlFor="custom-target-crop"
            >
              Custom Package Target
            </label>
            <input
              id="custom-target-crop"
              type="text"
              value={customInputTarget}
              onChange={(event) => {
                const nextCustom = event.target.value;
                onCustomInputTargetChange(nextCustom);
                onInputTargetChange(nextCustom.trim());
              }}
              placeholder="Enter package target"
              className={FIELD_CLASS}
              autoComplete="off"
            />
          </div>
        ) : null}
      </>
    );
  } else if (!usesCategoryDerivedInputTarget) {
    packageTargetFields = (
      <div>
        <label className="mb-1 block text-[13px] text-[#686868]" htmlFor="package-target">
          Package Target
        </label>
        <input
          id="package-target"
          type="text"
          value={inputTarget}
          onChange={(event) => {
            const nextValue = event.target.value;
            onCustomInputTargetChange('');
            onInputTargetChange(nextValue);
          }}
          placeholder="Enter package target"
          className={FIELD_CLASS}
          autoComplete="off"
        />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <div className="mb-2 w-fit rounded-[48px] border border-[#E4E4E6] bg-white px-3 py-1 text-[11px] font-medium uppercase tracking-wide text-[#9ca3af]">
          Step 1 of 3
        </div>
        <h3 className="text-[16px] font-semibold text-[#1e1e1e]">Basic Package Details</h3>
      </div>

      <div>
        <label className="mb-1 block text-[13px] text-[#686868]" htmlFor="package-name">
          Package Name
        </label>
        <input
          id="package-name"
          type="text"
          value={name}
          onChange={(event) => onNameChange(event.target.value)}
          placeholder="Enter name"
          className={FIELD_CLASS}
          autoComplete="off"
        />
      </div>

      <div>
        <label className="mb-1 block text-[13px] text-[#686868]" htmlFor="financing-category">
          Financing Category
        </label>
        <select
          id="financing-category"
          value={inputFinancingCategoryId > 0 ? String(inputFinancingCategoryId) : ''}
          onChange={({ target: { value } }) => {
            onInputFinancingCategoryIdChange(value === '' ? 0 : Number(value));
          }}
          disabled={categoriesLoading}
          className={FIELD_CLASS}
        >
          <option value="">Select</option>
          {categoryOptions.map((option) => (
            <option key={option.id} value={option.id}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="mb-1 block text-[13px] text-[#686868]" htmlFor="subscription-type">
          Subscription Type
        </label>
        <select
          id="subscription-type"
          value={subScriptionType > 0 ? String(subScriptionType) : ''}
          onChange={({ target: { value } }) => {
            onSubScriptionTypeChange(value === '' ? 0 : Number(value));
          }}
          className={FIELD_CLASS}
        >
          <option value="">Select</option>
          {SUBSCRIPTION_TYPE_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      {packageTargetFields}

      <div>
        <label className="mb-1 block text-[13px] text-[#686868]" htmlFor="production-season">
          Season for the package
        </label>
        <select
          id="production-season"
          value={inputSeason}
          onChange={(event) => onInputSeasonChange(event.target.value)}
          className={FIELD_CLASS}
        >
          <option value="">Select</option>
          {PRODUCTION_SEASON_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
};

export default StepBasicDetails;
