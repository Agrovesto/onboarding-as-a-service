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
  'w-full appearance-none rounded-[12px] border border-[#e4e4e6] bg-white px-4 py-4 text-[13px] text-[#1e1e1e] shadow-[0px_1px_2px_0px_rgba(229,229,229,0.38)] outline-none focus:border-[#059669]';

const FIELD_INPUT_CLASS =
  'w-full rounded-[12px] border border-[#e4e4e6] bg-white px-4 py-4 text-[13px] text-[#1e1e1e] shadow-[0px_1px_2px_0px_rgba(229,229,229,0.38)] outline-none focus:border-[#059669]';

/**
 * Generates a unique id for new input item rows.
 */
function createInputItemId(): string {
  return `input-item-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

/**
 * Step 2 — define input structure (physical products or monetary amount).
 * Layout matches Figma node 1574:57917.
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

  /**
   * Adds a product to the package items list and expands it for editing.
   *
   * @param productId - Organization product id to add
   */
  const handleAddProduct = (productId: number): void => {
    if (!productId || productId <= 0) {
      return;
    }
    const product = products.find((row) => row.id === productId);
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
    const collapsedExisting = inputItems.map((item) => ({
      ...item,
      isExpanded: false,
    }));
    onInputItemsChange([...collapsedExisting, newItem]);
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
        <div className="mb-2 w-fit rounded-[48px] border border-[#E5E5E5] bg-white px-3 py-1.5 text-[13px] font-medium text-[#686868]">
          Step 2 of 3
        </div>
        <h3 className="text-[16px] font-semibold text-[#1e1e1e]">Input Structure</h3>
      </div>

      <div className="flex gap-2 rounded-[12px] border border-[#E9E9E9] bg-[#f7f7f7] p-1">
        <button
          type="button"
          onClick={() => onStructureChange('physical')}
          className={`flex-1 rounded-[10px] px-2 py-2 text-[13px] ${
            structure === 'physical'
              ? 'border border-[#ececf0] bg-white text-[#1e1e1e]'
              : 'text-[#686868]'
          }`}
        >
          Physical
        </button>
        <button
          type="button"
          onClick={() => onStructureChange('monetary')}
          className={`flex-1 rounded-[10px] px-2 py-2 text-[13px] ${
            structure === 'monetary'
              ? 'border border-[#ececf0] bg-white text-[#1e1e1e]'
              : 'text-[#686868]'
          }`}
        >
          Monetarily
        </button>
      </div>

      {structure === 'monetary' ? (
        <div>
          <label className="mb-2 block text-[13px] text-[#686868]" htmlFor="monetary-amount">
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
            <label className="mb-2 block text-[13px] text-[#686868]" htmlFor="product-select">
              Product
            </label>
            {productsLoading ? (
              <div className="flex items-center gap-2 text-[13px] text-[#686868]">
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading products...
              </div>
            ) : (
              <select
                id="product-select"
                value={selectedProductId > 0 ? String(selectedProductId) : ''}
                onChange={({ target: { value } }) => {
                  const nextId = value === '' ? 0 : Number(value);
                  onSelectedProductIdChange(nextId);
                  if (nextId > 0) {
                    handleAddProduct(nextId);
                  }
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
            )}
          </div>

          {inputItems.length > 0 ? (
            <div className="space-y-4 rounded-[12px] border border-dashed border-[#dbdbdf] bg-[#f8f8f8] p-3">
              {inputItems.map((item) => (
                <div key={item.id} className="flex items-start gap-3">
                  <div className="min-w-0 flex-1 rounded-[12px] border border-[#e7e7e9] bg-white p-4 shadow-[0px_1px_2px_0px_rgba(229,229,229,0.38)]">
                    <button
                      type="button"
                      onClick={() => handleToggleExpanded(item.id)}
                      className="flex w-full items-center justify-between gap-2 text-left text-[13px] text-[#1e1e1e]"
                    >
                      <span className="truncate">{item.productName}</span>
                      {item.isExpanded ? (
                        <ChevronUp className="h-3.5 w-3.5 shrink-0 text-[#686868]" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#686868]" />
                      )}
                    </button>

                    {item.isExpanded ? (
                      <div className="mt-6 space-y-2">
                        <div>
                          <label className="mb-2 block text-[13px] text-[#686868]">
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
                          <label className="mb-2 block text-[13px] text-[#686868]">
                            Unit Cost
                          </label>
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

                  <button
                    type="button"
                    onClick={() => handleRemoveItem(item.id)}
                    className="mt-4 shrink-0 text-[#FF383C] hover:text-[#dc2626]"
                    aria-label={`Remove ${item.productName}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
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
