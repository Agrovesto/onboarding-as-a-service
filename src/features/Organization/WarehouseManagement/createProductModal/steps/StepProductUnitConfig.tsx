import { PRODUCT_UNIT_TYPE_OPTIONS } from '@/utils/warehouseProducts';

export interface StepProductUnitConfigProps {
  unitType: string;
  onUnitTypeChange: (value: string) => void;
  minimumOrderQuantity: string;
  onMinimumOrderQuantityChange: (value: string) => void;
  maximumOrderQuantity: string;
  onMaximumOrderQuantityChange: (value: string) => void;
}

const fieldClass =
  'w-full rounded-[12px] border border-[#E4E4E6] bg-white px-3 py-2.5 text-[14px] text-[#1e1e1e] outline-none focus:border-transparent focus:ring-2 focus:ring-[#059669]';

const StepProductUnitConfig = ({
  unitType,
  onUnitTypeChange,
  minimumOrderQuantity,
  onMinimumOrderQuantityChange,
  maximumOrderQuantity,
  onMaximumOrderQuantityChange,
}: StepProductUnitConfigProps) => (
  <div className="space-y-4">
    <div>
      <div className="mb-2 w-fit rounded-[48px] border border-[#E4E4E6] bg-white px-3 py-1 text-[11px] font-medium uppercase tracking-wide text-[#9ca3af]">
        Step 2 of 3
      </div>
      <h3 className="text-[16px] font-semibold text-[#1e1e1e]">Unit Configuration</h3>
    </div>
    <div>
      <label className="mb-1 block text-[13px] text-[#686868]" htmlFor="product-unit-type">
        Unit Type
      </label>
      <select
        id="product-unit-type"
        value={unitType}
        onChange={(e) => onUnitTypeChange(e.target.value)}
        className={fieldClass}
      >
        <option value="">Select</option>
        {PRODUCT_UNIT_TYPE_OPTIONS.map((opt) => (
          <option key={opt} value={opt}>
            {opt}
          </option>
        ))}
      </select>
    </div>
    <div>
      <label className="mb-1 block text-[13px] text-[#686868]" htmlFor="product-min-qty">
        Minimum Order Quantity (Optional)
      </label>
      <input
        id="product-min-qty"
        type="text"
        inputMode="decimal"
        value={minimumOrderQuantity}
        onChange={(e) => onMinimumOrderQuantityChange(e.target.value.replace(/[^\d.]/g, ''))}
        placeholder="Enter"
        className={fieldClass}
      />
    </div>
    <div>
      <label className="mb-1 block text-[13px] text-[#686868]" htmlFor="product-max-qty">
        Maximum Order Quantity (Optional)
      </label>
      <input
        id="product-max-qty"
        type="text"
        inputMode="decimal"
        value={maximumOrderQuantity}
        onChange={(e) => onMaximumOrderQuantityChange(e.target.value.replace(/[^\d.]/g, ''))}
        placeholder="Enter"
        className={fieldClass}
      />
    </div>
  </div>
);

export default StepProductUnitConfig;
