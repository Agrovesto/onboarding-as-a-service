import { Camera, ChevronDown, Loader2 } from 'lucide-react';
import { useRef } from 'react';

import {
  FIELD_INPUT_CLASS,
  FIELD_LABEL_CLASS,
  FIELD_SELECT_CLASS,
} from './recordRepaymentConstants';

export type OrganizationProductOption = {
  id: number;
  productName: string;
};

export interface RecordRepaymentProduceFieldsProps {
  products: OrganizationProductOption[];
  productsLoading: boolean;
  organizationProductId: number | '';
  onProductChange: (value: number | '') => void;
  quantityBrought: string;
  onQuantityChange: (value: string) => void;
  grade: string;
  onGradeChange: (value: string) => void;
  marketPricePerUnit: string;
  onMarketPriceChange: (value: string) => void;
  warehouseReceiptId: string;
  onWarehouseReceiptIdChange: (value: string) => void;
  produceImage: File | null;
  produceImagePreviewUrl: string | null;
  onProduceImageChange: (file: File | null) => void;
}

/**
 * Produce repayment form fields matching Record Repayment Figma (produce path).
 */
const RecordRepaymentProduceFields: React.FC<RecordRepaymentProduceFieldsProps> = ({
  products,
  productsLoading,
  organizationProductId,
  onProductChange,
  quantityBrought,
  onQuantityChange,
  grade,
  onGradeChange,
  marketPricePerUnit,
  onMarketPriceChange,
  warehouseReceiptId,
  onWarehouseReceiptIdChange,
  produceImage,
  produceImagePreviewUrl,
  onProduceImageChange,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  /**
   * Opens the hidden file picker for the produce image.
   */
  const openFilePicker = (): void => {
    fileInputRef.current?.click();
  };

  return (
    <div className="space-y-4">
      <div>
        <label className={FIELD_LABEL_CLASS} htmlFor="repayment-crop-type">
          Crop Type
        </label>
        {productsLoading ? (
          <div className="flex items-center gap-2 text-[13px] text-[#686868]">
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading products...
          </div>
        ) : (
          <div className="relative">
            <select
              id="repayment-crop-type"
              value={organizationProductId}
              onChange={(event) => {
                const { value } = event.target;
                onProductChange(value === '' ? '' : Number(value));
              }}
              disabled={products.length === 0}
              className={FIELD_SELECT_CLASS}
            >
              <option value="">Select</option>
              {products.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.productName}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#686868]" />
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className={FIELD_LABEL_CLASS} htmlFor="repayment-quantity">
            Quantity (KG)
          </label>
          <input
            id="repayment-quantity"
            type="number"
            min={0}
            step="any"
            value={quantityBrought}
            onChange={(event) => onQuantityChange(event.target.value)}
            placeholder="Enter kg"
            className={FIELD_INPUT_CLASS}
          />
        </div>
        <div>
          <label className={FIELD_LABEL_CLASS} htmlFor="repayment-grade">
            Grade
          </label>
          <input
            id="repayment-grade"
            type="text"
            value={grade}
            onChange={(event) => onGradeChange(event.target.value)}
            placeholder="Enter grade"
            className={FIELD_INPUT_CLASS}
          />
        </div>
      </div>

      <div>
        <label className={FIELD_LABEL_CLASS} htmlFor="repayment-market-price">
          Market Price per Unit
        </label>
        <input
          id="repayment-market-price"
          type="text"
          inputMode="decimal"
          value={marketPricePerUnit}
          onChange={(event) => onMarketPriceChange(event.target.value)}
          placeholder="Enter amount"
          className={FIELD_INPUT_CLASS}
        />
      </div>

      <div>
        <label className={FIELD_LABEL_CLASS} htmlFor="repayment-warehouse-receipt">
          Warehouse Receipt ID
        </label>
        <input
          id="repayment-warehouse-receipt"
          type="text"
          value={warehouseReceiptId}
          onChange={(event) => onWarehouseReceiptIdChange(event.target.value)}
          placeholder="Enter ID"
          className={FIELD_INPUT_CLASS}
        />
      </div>

      <div>
        <p className={FIELD_LABEL_CLASS}>Produce Image</p>
        <button
          type="button"
          onClick={openFilePicker}
          className="flex w-full flex-col items-center justify-center gap-2 rounded-[12px] border border-dashed border-[#d1d5db] bg-white px-4 py-8 transition-colors hover:border-[#059669]"
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0] ?? null;
              onProduceImageChange(file);
              event.target.value = '';
            }}
          />
          {produceImagePreviewUrl ? (
            <>
              <img
                src={produceImagePreviewUrl}
                alt="Produce preview"
                className="h-24 w-24 rounded-[8px] object-cover"
              />
              <p className="text-[14px] font-medium text-[#059669]">
                {produceImage?.name ?? 'Change Image'}
              </p>
            </>
          ) : (
            <>
              <Camera className="h-6 w-6 text-[#9ca3af]" />
              <p className="text-[14px] font-medium text-[#059669]">Tap to Upload Image</p>
            </>
          )}
        </button>
      </div>
    </div>
  );
};

export default RecordRepaymentProduceFields;
