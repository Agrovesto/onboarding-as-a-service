import { ChevronDown, ChevronUp, Loader2, Trash2 } from 'lucide-react';
import { useMemo } from 'react';

import type {
  CreatePackageInputItem,
  PackageStructureMode,
} from '../createPackageTypes';

import type { GetProductsResponse } from '@/services/organization/type';

type ProductRow = GetProductsResponse['data'][number];

export interface StepInputStructureProps {
  structure: PackageStructureMode;
  onStructureChange: (mode: PackageStructureMode) => void;
  inputItems: CreatePackageInputItem[];
  onInputItemsChange: (items: CreatePackageInputItem[]) => void;
  monetaryAmount: string;
  onMonetaryAmountChange: (value: string) => void;
  products: ProductRow[];
  productsLoading: boolean;
  selectedProductId: number;
  onSelectedProductIdChange: (id: number) => void;
}

const FIELD_SELECT_CLASS =
  'w-full appearance-none rounded-[10px] border border-[#e4e4e6] bg-white px-3 py-2 text-[14px] text-[#1e1e1e] outline-none focus:border-[#059669]';

const FIELD_INPUT_CLASS =
  'w-full rounded-[10px] border border-[#e4e4e6] bg-white px-3 py-2 text-[14px] text-[#1e1e1e] outline-none focus:border-[#059669]';

/**
 * Generates a unique id for new input item rows.
 */
function createInputItemId(): string {
  return `input-item-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

/**
 * Step 2 — define input structure (physical products or monetary amount).
 */
const StepInputStructure: React.FC<StepInputStructureProps> = ({
  structure,
  onStructureChange,
  inputItems,
  onInputItemsChange,
  monetaryAmount,
  onMonetaryAmountChange,
  products,
  productsLoading,
  selectedProductId,
  onSelectedProductIdChange,
}) => {
  const availableProducts = useMemo(
    () =>
      products.filter(
        (product) =>
          !inputItems.some((item) => item.organizationProductId === product.id),
      ),
    [products, inputItems],
  );

  const handleAddProduct = (): void => {
    if (!selectedProductId || selectedProductId <= 0) {
      return;
    }
    const product = products.find((row) => row.id === selectedProductId);
    if (product == null) {
      return;
    }
    const newItem: CreatePackageInputItem = {
      id: createInputItemId(),
      organizationProductId: product.id,
      productName: product.productName,
      unitType: product.unitType,
      quantity: '',
      unitCost: '',
      isExpanded: true,
    };
    onInputItemsChange([...inputItems, newItem]);
    onSelectedProductIdChange(0);
  };

  const handleRemoveItem = (itemId: string): void => {
    onInputItemsChange(inputItems.filter((item) => item.id !== itemId));
  };

  const handleToggleExpanded = (itemId: string): void => {
    onInputItemsChange(
      inputItems.map((item) =>
        item.id === itemId ? { ...item, isExpanded: !item.isExpanded } : item,
      ),
    );
  };

  const handleUpdateItem = (
    itemId: string,
    patch: Partial<Pick<CreatePackageInputItem, 'quantity' | 'unitCost'>>,
  ): void => {
    onInputItemsChange(
      inputItems.map((item) => (item.id === itemId ? { ...item, ...patch } : item)),
    );
  };

  return (
    <div className="space-y-4">
      <div>
        <div className="mb-2 w-fit rounded-[48px] border border-[#E4E4E6] bg-white px-3 py-1 text-[11px] font-medium uppercase tracking-wide text-[#9ca3af]">
          Step 2 of 3
        </div>
        <h3 className="text-[16px] font-semibold text-[#1e1e1e]">Input Structure</h3>
      </div>

      <div className="flex rounded-[12px] border border-[#E9E9E9] bg-[#f7f7f7] p-1">
        <button
          type="button"
          onClick={() => onStructureChange('physical')}
          className={`flex-1 rounded-[10px] px-4 py-2 text-[14px] font-medium ${
            structure === 'physical'
              ? 'bg-white text-[#1e1e1e] shadow-sm'
              : 'text-[#686868]'
          }`}
        >
          Physical
        </button>
        <button
          type="button"
          onClick={() => onStructureChange('monetary')}
          className={`flex-1 rounded-[10px] px-4 py-2 text-[14px] font-medium ${
            structure === 'monetary'
              ? 'bg-white text-[#1e1e1e] shadow-sm'
              : 'text-[#686868]'
          }`}
        >
          Monetarily
        </button>
      </div>

      {structure === 'monetary' ? (
        <div>
          <label className="mb-1 block text-[13px] text-[#686868]" htmlFor="monetary-amount">
            Amount
          </label>
          <input
            id="monetary-amount"
            type="number"
            min={0}
            value={monetaryAmount}
            onChange={(event) => onMonetaryAmountChange(event.target.value)}
            placeholder="Enter amount"
            className={FIELD_INPUT_CLASS}
          />
        </div>
      ) : (
        <>
          <div>
            <label className="mb-1 block text-[13px] text-[#686868]" htmlFor="product-select">
              Product
            </label>
            {productsLoading ? (
              <div className="flex items-center gap-2 text-[13px] text-[#686868]">
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading products...
              </div>
            ) : (
              <div className="flex gap-2">
                <select
                  id="product-select"
                  value={selectedProductId > 0 ? String(selectedProductId) : ''}
                  onChange={({ target: { value } }) => {
                    onSelectedProductIdChange(value === '' ? 0 : Number(value));
                  }}
                  className={FIELD_SELECT_CLASS}
                >
                  <option value="">Select</option>
                  {availableProducts.map((product) => (
                    <option key={product.id} value={product.id}>
                      {product.productName}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleAddProduct}
                  disabled={!selectedProductId || selectedProductId <= 0}
                  className="shrink-0 rounded-[10px] border border-[#059669] bg-[#059669] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#047857] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Add
                </button>
              </div>
            )}
          </div>

          {inputItems.length > 0 ? (
            <div className="space-y-3 rounded-[12px] border border-dashed border-[#e4e4e6] p-3">
              {inputItems.map((item) => (
                <div
                  key={item.id}
                  className="rounded-[12px] border border-[#efeff3] bg-white p-3"
                >
                  <div className="mb-3 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => handleToggleExpanded(item.id)}
                      className="flex items-center gap-2 text-[14px] font-medium text-[#1e1e1e]"
                    >
                      {item.productName}
                      {item.isExpanded ? (
                        <ChevronUp className="h-4 w-4 text-[#686868]" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-[#686868]" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveItem(item.id)}
                      className="text-[#FF383C] hover:text-[#dc2626]"
                      aria-label={`Remove ${item.productName}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  {item.isExpanded ? (
                    <div className="space-y-3">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="mb-1 block text-[13px] text-[#686868]">
                            Quantity
                          </label>
                          <input
                            type="number"
                            min={0}
                            value={item.quantity}
                            onChange={(event) =>
                              handleUpdateItem(item.id, { quantity: event.target.value })
                            }
                            placeholder="0"
                            className={FIELD_INPUT_CLASS}
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-[13px] text-[#686868]">Unit</label>
                          <input
                            type="text"
                            value={item.unitType || '—'}
                            readOnly
                            className={`${FIELD_INPUT_CLASS} bg-[#f9fafb] text-[#686868]`}
                          />
                        </div>
                      </div>
                      <div>
                        <label className="mb-1 block text-[13px] text-[#686868]">Unit Cost</label>
                        <input
                          type="number"
                          min={0}
                          value={item.unitCost}
                          onChange={(event) =>
                            handleUpdateItem(item.id, { unitCost: event.target.value })
                          }
                          placeholder="Enter cost"
                          className={FIELD_INPUT_CLASS}
                        />
                      </div>
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          ) : null}
        </>
      )}
    </div>
  );
};

export default StepInputStructure;
