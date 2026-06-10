import {
  PRODUCTION_SEASON_OPTIONS,
  SUBSCRIPTION_TYPE_OPTIONS,
  TARGET_CROP_OPTIONS,
} from '../data/packageSelectOptions';

export type FinancingCategoryOption = {
  id: number;
  label: string;
};

export interface StepBasicDetailsProps {
  name: string;
  onNameChange: (value: string) => void;
  inputFinancingConfigurationId: number;
  onInputFinancingConfigurationIdChange: (id: number) => void;
  categoryOptions: FinancingCategoryOption[];
  categoriesLoading: boolean;
  subScriptionType: number;
  onSubScriptionTypeChange: (value: number) => void;
  inputTarget: string;
  onInputTargetChange: (value: string) => void;
  inputSeason: string;
  onInputSeasonChange: (value: string) => void;
}

const FIELD_CLASS =
  'w-full rounded-[12px] border border-[#E4E4E6] bg-white px-3 py-2.5 text-[14px] text-[#1e1e1e] outline-none focus:border-transparent focus:ring-2 focus:ring-[#059669]';

/**
 * Step 1 — basic package details (name, category, subscription, crop, season).
 */
const StepBasicDetails: React.FC<StepBasicDetailsProps> = ({
  name,
  onNameChange,
  inputFinancingConfigurationId,
  onInputFinancingConfigurationIdChange,
  categoryOptions,
  categoriesLoading,
  subScriptionType,
  onSubScriptionTypeChange,
  inputTarget,
  onInputTargetChange,
  inputSeason,
  onInputSeasonChange,
}) => (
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
        value={inputFinancingConfigurationId > 0 ? String(inputFinancingConfigurationId) : ''}
        onChange={({ target: { value } }) => {
          onInputFinancingConfigurationIdChange(value === '' ? 0 : Number(value));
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

    <div>
      <label className="mb-1 block text-[13px] text-[#686868]" htmlFor="target-crop">
        Target Crop
      </label>
      <select
        id="target-crop"
        value={inputTarget}
        onChange={(event) => onInputTargetChange(event.target.value)}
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

    <div>
      <label className="mb-1 block text-[13px] text-[#686868]" htmlFor="production-season">
        Production Season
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

export default StepBasicDetails;
