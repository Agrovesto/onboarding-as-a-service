import type { NormalizedProductCategoryOption } from '@/utils/warehouseProducts';

export interface StepProductBasicDetailsProps {
  productName: string;
  onProductNameChange: (value: string) => void;
  productCode: string;
  onProductCodeChange: (value: string) => void;
  productCategoryId: number;
  onProductCategoryIdChange: (id: number) => void;
  categoryOptions: NormalizedProductCategoryOption[];
  categoriesLoading: boolean;
  season: string;
  onSeasonChange: (value: string) => void;
}

const fieldClass =
  'w-full rounded-[12px] border border-[#E4E4E6] bg-white px-3 py-2.5 text-[14px] text-[#1e1e1e] outline-none focus:border-transparent focus:ring-2 focus:ring-[#059669]';

const StepProductBasicDetails = ({
  productName,
  onProductNameChange,
  productCode,
  onProductCodeChange,
  productCategoryId,
  onProductCategoryIdChange,
  categoryOptions,
  categoriesLoading,
  season,
  onSeasonChange,
}: StepProductBasicDetailsProps) => (
  <div className="space-y-4">
    <div>
      <div className="mb-2 w-fit rounded-[48px] border border-[#E4E4E6] bg-white px-3 py-1 text-[11px] font-medium uppercase tracking-wide text-[#9ca3af]">
        Step 1 of 3
      </div>
      <h3 className="text-[16px] font-semibold text-[#1e1e1e]">Basic Package Details</h3>
    </div>
    <div>
      <label className="mb-1 block text-[13px] text-[#686868]" htmlFor="product-name">
        Product Name
      </label>
      <input
        id="product-name"
        type="text"
        value={productName}
        onChange={(e) => onProductNameChange(e.target.value)}
        placeholder="Enter name"
        className={fieldClass}
        autoComplete="off"
      />
    </div>
    <div>
      <label className="mb-1 block text-[13px] text-[#686868]" htmlFor="product-sku">
        SKU
      </label>
      <input
        id="product-sku"
        type="text"
        value={productCode}
        onChange={(e) => onProductCodeChange(e.target.value)}
        placeholder="FERT-NPK-002"
        className={fieldClass}
        autoComplete="off"
      />
    </div>
    <div>
      <label className="mb-1 block text-[13px] text-[#686868]" htmlFor="product-category">
        Category
      </label>
      <select
        id="product-category"
        value={productCategoryId > 0 ? String(productCategoryId) : ''}
        onChange={(e) => {
          const v = e.target.value;
          onProductCategoryIdChange(v === '' ? 0 : Number(v));
        }}
        disabled={categoriesLoading}
        className={fieldClass}
      >
        <option value="">Select</option>
        {categoryOptions.map((opt) => (
          <option key={opt.id} value={opt.id}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
    <div>
      <label className="mb-1 block text-[13px] text-[#686868]" htmlFor="product-season">
        Season Tag
      </label>
      <input
        id="product-season"
        type="text"
        value={season}
        onChange={(e) => onSeasonChange(e.target.value)}
        placeholder="Enter tag"
        className={fieldClass}
        autoComplete="off"
      />
    </div>
  </div>
);

export default StepProductBasicDetails;
