import { ChevronDown, ChevronUp, Loader2, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';

import { Add_Product_Input_Icon } from '@/components/iconSvgs';
import Modal from '@/components/ui/modal';
import { useAppSelector } from '@/hooks';
import { getProducts } from '@/services/organization';
import {
  addInputToPackage,
  changeInputPackage,
} from '@/services/organization/input-financing/inputfinancing.service';
import type {
  ChangePackageInputPayload,
  GetPackagesDetailsResponse,
} from '@/services/organization/input-financing/inputfinancing.service.types';
import type { GetProductsResponse } from '@/services/organization/type';
import { selectBusinessCode } from '@/states/slices/businessReducer';
import { getApiErrorMessage } from '@/utils/getApiErrorMessage';

type PackageInputRow = GetPackagesDetailsResponse['data']['packageInputs'][number];
type ProductRow = GetProductsResponse['data'][number];

export type InputStructureMode = 'physical' | 'monetary';

export interface DefineInputStructureModalProps {
  isOpen: boolean;
  onClose: () => void;
  packageId: number;
  /** Existing package input being edited. When null, the modal adds new inputs. */
  inputRow: PackageInputRow | null;
  onSuccess: () => void;
}

/** A single product entry staged for bulk-add in add mode. */
interface StagedInputItem {
  id: string;
  organizationProductId: number;
  quantity: string;
  unitCost: string;
  /** Whether this card is expanded in the accordion. */
  expanded: boolean;
}

const FIELD_SELECT_CLASS =
  'w-full appearance-none rounded-[10px] border border-[#e4e4e6] bg-white px-3 py-2 text-[14px] text-[#1e1e1e] outline-none focus:border-[#059669]';

const FIELD_INPUT_CLASS =
  'w-full rounded-[10px] border border-[#e4e4e6] bg-white px-3 py-2 text-[14px] text-[#1e1e1e] outline-none focus:border-[#059669]';

/**
 * Returns the submit-button label based on mode and submission state.
 *
 * @param addMode - Whether the modal is in add mode.
 * @param submitting - Whether a submission is in progress.
 * @returns The label string.
 */
const getSubmitLabel = (addMode: boolean, submitting: boolean): string => {
  if (addMode) return submitting ? 'Adding...' : 'Add';
  return submitting ? 'Saving...' : 'Save Changes';
};

/**
 * Generates a lightweight unique id for staged items.
 *
 * @returns A random hex string prefixed with "item-".
 */
const generateItemId = (): string =>
  `item-${Math.random().toString(16).slice(2, 10)}`;

/**
 * Modal for adding one or more product inputs (add mode) or editing an
 * existing input structure (edit mode).
 *
 * Add mode — matches Figma "Add Product Input":
 *   - Product dropdown to select and stage a product
 *   - Expandable cards per staged product with Quantity + Unit Cost
 *   - Multi-product: each staged item is posted individually on submit
 *
 * Edit mode — Physical / Monetary toggle (unchanged).
 */
const DefineInputStructureModal: React.FC<DefineInputStructureModalProps> = ({
  isOpen,
  onClose,
  packageId,
  inputRow,
  onSuccess,
}) => {
  const businessCode = useAppSelector(selectBusinessCode);
  const isAddMode = inputRow == null;

  // ── Products ────────────────────────────────────────────────
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [productsLoading, setProductsLoading] = useState<boolean>(false);

  // ── Add-mode state ──────────────────────────────────────────
  const [selectedProductId, setSelectedProductId] = useState<number>(0);
  const [stagedItems, setStagedItems] = useState<StagedInputItem[]>([]);

  // ── Edit-mode state ─────────────────────────────────────────
  const [structureMode, setStructureMode] = useState<InputStructureMode>('physical');
  const [organizationProductId, setOrganizationProductId] = useState<number>(0);
  const [quantity, setQuantity] = useState<string>('');
  const [unitCost, setUnitCost] = useState<string>('');
  const [amount, setAmount] = useState<string>('');

  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // ── Load products ────────────────────────────────────────────
  const loadProducts = useCallback(async (): Promise<void> => {
    if (!businessCode) return;
    setProductsLoading(true);
    try {
      const response = await getProducts({ businessCode });
      if (response.succeeded && Array.isArray(response.data)) {
        setProducts(response.data);
      } else {
        setProducts([]);
      }
    } catch (error) {
      console.error('Failed to load products for input structure', error);
      setProducts([]);
    } finally {
      setProductsLoading(false);
    }
  }, [businessCode]);

  useEffect(() => {
    if (!isOpen) return;
    void loadProducts();
  }, [isOpen, loadProducts]);

  // ── Seed state on open ───────────────────────────────────────
  useEffect(() => {
    if (!isOpen) return;
    if (inputRow == null) {
      setSelectedProductId(0);
      setStagedItems([]);
      return;
    }
    setOrganizationProductId(inputRow.organizationProductId);
    setQuantity(String(inputRow.quantity));
    setUnitCost(String(inputRow.unitCost));
    setAmount(String(inputRow.totalCost));
    setStructureMode(
      inputRow.inputType.toLowerCase().includes('monet') ? 'monetary' : 'physical',
    );
  }, [isOpen, inputRow]);

  // ── Product name lookup ──────────────────────────────────────
  const productNameById = useMemo((): Record<number, string> => {
    return products.reduce<Record<number, string>>((acc, p) => {
      acc[p.id] = p.productName;
      return acc;
    }, {});
  }, [products]);

  // ── Edit-mode helpers ────────────────────────────────────────
  const editSelectedProduct = useMemo(
    () => products.find((p) => p.id === organizationProductId) ?? null,
    [products, organizationProductId],
  );

  const editUnitLabel =
    editSelectedProduct != null && editSelectedProduct.unitType.trim() !== ''
      ? editSelectedProduct.unitType
      : '—';

  // ── Add-mode: stage a product when selected ──────────────────
  const handleProductSelect = (productId: number): void => {
    setSelectedProductId(0);
    if (productId <= 0) return;
    setStagedItems((prev) => [
      ...prev,
      {
        id: generateItemId(),
        organizationProductId: productId,
        quantity: '',
        unitCost: '',
        expanded: true,
      },
    ]);
  };

  const handleRemoveStagedItem = (id: string): void => {
    setStagedItems((prev) => prev.filter((item) => item.id !== id));
  };

  const handleToggleExpand = (id: string): void => {
    setStagedItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, expanded: !item.expanded } : item,
      ),
    );
  };

  const handleStagedFieldChange = (
    id: string,
    field: 'quantity' | 'unitCost',
    value: string,
  ): void => {
    setStagedItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item)),
    );
  };

  // ── Submit ───────────────────────────────────────────────────
  const handleSave = async (): Promise<void> => {
    if (!businessCode) return;

    if (isAddMode) {
      if (stagedItems.length === 0) {
        toast.error('Please select at least one product to add.');
        return;
      }

      for (const item of stagedItems) {
        const parsedQuantity = Number(item.quantity);
        const parsedUnitCost = Number(item.unitCost);
        if (!Number.isFinite(parsedQuantity) || parsedQuantity <= 0) {
          toast.error(
            `Please enter a valid quantity for "${productNameById[item.organizationProductId] ?? 'product'}".`,
          );
          return;
        }
        if (!Number.isFinite(parsedUnitCost) || parsedUnitCost < 0) {
          toast.error(
            `Please enter a valid unit cost for "${productNameById[item.organizationProductId] ?? 'product'}".`,
          );
          return;
        }
      }

      setIsSubmitting(true);
      let successCount = 0;
      try {
        for (const item of stagedItems) {
          const unitOfMeasure = products.find(
            (p) => p.id === item.organizationProductId,
          )?.unitType.trim() ?? '';
          const payload: ChangePackageInputPayload = {
            organizationProductId: item.organizationProductId,
            quantity: Number(item.quantity),
            unitCost: Number(item.unitCost),
            unitOfMeasure,
          };
          const response = await addInputToPackage(
            { businessCode },
            packageId,
            payload,
          );
          if (!response.succeeded) {
            toast.error(
              response.message ||
              `Failed to add "${productNameById[item.organizationProductId] ?? 'product'}".`,
            );
          } else {
            successCount += 1;
          }
        }
        if (successCount > 0) {
          toast.success(
            successCount === 1
              ? 'Input added to package.'
              : `${successCount} inputs added to package.`,
          );
          onSuccess();
          onClose();
        }
      } catch (error) {
        console.error('Failed to add package inputs', error);
        toast.error(getApiErrorMessage(error, 'Failed to add package input.'));
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    // ── Edit mode ──────────────────────────────────────────────
    const parsedQuantity = Number(quantity);
    const parsedUnitCost = Number(unitCost);
    const parsedAmount = Number(amount);
    const unitOfMeasure = editSelectedProduct?.unitType.trim() ?? '';

    let payload: ChangePackageInputPayload;

    if (structureMode === 'monetary') {
      if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
        toast.error('Please enter a valid amount.');
        return;
      }
      payload = {
        organizationProductId: inputRow.organizationProductId,
        quantity: 1,
        unitCost: parsedAmount,
        unitOfMeasure,
      };
    } else {
      if (!organizationProductId || organizationProductId <= 0) {
        toast.error('Please select an input type.');
        return;
      }
      if (!Number.isFinite(parsedQuantity) || parsedQuantity <= 0) {
        toast.error('Please enter a valid quantity.');
        return;
      }
      if (!Number.isFinite(parsedUnitCost) || parsedUnitCost < 0) {
        toast.error('Please enter a valid unit cost.');
        return;
      }
      payload = {
        organizationProductId,
        quantity: parsedQuantity,
        unitCost: parsedUnitCost,
        unitOfMeasure,
      };
    }

    setIsSubmitting(true);
    try {
      const response = await changeInputPackage(
        { businessCode },
        packageId,
        inputRow.inputId,
        payload,
      );
      if (!response.succeeded) {
        toast.error(response.message || 'Failed to save input structure.');
        return;
      }
      toast.success(response.message || 'Input structure updated.');
      onSuccess();
      onClose();
    } catch (error) {
      console.error('Failed to save package input', error);
      toast.error(getApiErrorMessage(error, 'Failed to save input structure.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  // ── Products available for add dropdown (exclude already staged) ──
  const availableProducts = useMemo(() => {
    const stagedIds = new Set(stagedItems.map((i) => i.organizationProductId));
    return products.filter((p) => !stagedIds.has(p.id));
  }, [products, stagedItems]);

  return (
    <Modal isOpen={isOpen} onClose={onClose} width="539px">
      <div className="pb-6 pt-4">
        {/* Header */}
        <div className="mb-6 flex flex-col items-center gap-2 text-center">
          <div className="flex items-center justify-center">
            <Add_Product_Input_Icon />
          </div>
          <h2 className="text-[18px] font-semibold text-[#1e1e1e]">
            {isAddMode ? 'Add Product Input' : 'Define Input Structure'}
          </h2>
          <p className="text-[13px] text-[#686868]">
            {isAddMode
              ? 'Choose additional product package inputs to include in this existing input package'
              : 'Select the agricultural inputs included in this financing package. Specify quantities and unit costs.'}
          </p>
        </div>

        {/* Body */}
        <div className="space-y-4 border-y border-[#efeff3] py-6 px-6 bg-[#FCFCFC]">
          {isAddMode ? (
            <>
              {/* Product dropdown */}
              <div>
                <label className="mb-1 block text-[13px] text-[#686868]">Product</label>
                {productsLoading ? (
                  <div className="flex items-center gap-2 text-[13px] text-[#686868]">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Loading products...
                  </div>
                ) : (
                  <select
                    value={selectedProductId > 0 ? String(selectedProductId) : ''}
                    onChange={(event) => {
                      const id = Number(event.target.value);
                      setSelectedProductId(id);
                      handleProductSelect(id);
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

              {/* Staged items list */}
              {stagedItems.length > 0 && (
                <div className="rounded-[12px] border border-dashed border-[#e4e4e6] p-3 space-y-3">
                  {stagedItems.map((item) => {
                    const productName =
                      productNameById[item.organizationProductId] ?? 'Product';
                    return (
                      <div
                        key={item.id}
                        className="rounded-[10px] border border-[#e4e4e6] bg-white"
                      >
                        {/* Card header */}
                        <div className="flex items-center justify-between px-4 py-3">
                          <button
                            type="button"
                            onClick={() => handleToggleExpand(item.id)}
                            className="flex flex-1 items-center justify-between text-left"
                          >
                            <span className="text-[14px] font-medium text-[#1e1e1e]">
                              {productName}
                            </span>
                            {item.expanded ? (
                              <ChevronUp className="h-4 w-4 text-[#686868]" />
                            ) : (
                              <ChevronDown className="h-4 w-4 text-[#686868]" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveStagedItem(item.id)}
                            className="ml-3 text-[#FF383C] hover:text-[#dc2626]"
                            aria-label={`Remove ${productName}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>

                        {/* Expanded fields */}
                        {item.expanded && (
                          <div className="space-y-3 border-t border-[#efeff3] px-4 pb-4 pt-3">
                            <div>
                              <label className="mb-1 block text-[13px] text-[#686868]">
                                Quantity
                              </label>
                              <input
                                type="number"
                                min={0}
                                value={item.quantity}
                                onChange={(event) =>
                                  handleStagedFieldChange(
                                    item.id,
                                    'quantity',
                                    event.target.value,
                                  )
                                }
                                placeholder="0"
                                className={FIELD_INPUT_CLASS}
                              />
                            </div>
                            <div>
                              <label className="mb-1 block text-[13px] text-[#686868]">
                                Unit Cost
                              </label>
                              <input
                                type="number"
                                min={0}
                                value={item.unitCost}
                                onChange={(event) =>
                                  handleStagedFieldChange(
                                    item.id,
                                    'unitCost',
                                    event.target.value,
                                  )
                                }
                                placeholder="Enter cost"
                                className={FIELD_INPUT_CLASS}
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          ) : (
            <>
              {/* Edit mode: Physical / Monetary toggle */}
              <p className="text-[14px] font-medium text-[#1e1e1e]">Input Structure</p>
              <div className="flex rounded-[12px] border border-[#E9E9E9] bg-[#f7f7f7] p-1">
                <button
                  type="button"
                  onClick={() => setStructureMode('physical')}
                  className={`flex-1 rounded-[10px] px-4 py-2 text-[14px] font-medium ${structureMode === 'physical'
                    ? 'bg-white text-[#1e1e1e] shadow-sm'
                    : 'text-[#686868]'
                    }`}
                >
                  Physical
                </button>
                <button
                  type="button"
                  onClick={() => setStructureMode('monetary')}
                  className={`flex-1 rounded-[10px] px-4 py-2 text-[14px] font-medium ${structureMode === 'monetary'
                    ? 'bg-white text-[#1e1e1e] shadow-sm'
                    : 'text-[#686868]'
                    }`}
                >
                  Monetarily
                </button>
              </div>

              {structureMode === 'monetary' ? (
                <div>
                  <label className="mb-1 block text-[13px] text-[#686868]">Amount</label>
                  <input
                    type="number"
                    min={0}
                    value={amount}
                    onChange={(event) => setAmount(event.target.value)}
                    placeholder="Enter amount"
                    className={FIELD_INPUT_CLASS}
                  />
                </div>
              ) : (
                <>
                  <div>
                    <label className="mb-1 block text-[13px] text-[#686868]">Input Type</label>
                    {productsLoading ? (
                      <div className="flex items-center gap-2 text-[13px] text-[#686868]">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Loading products...
                      </div>
                    ) : (
                      <select
                        value={organizationProductId > 0 ? String(organizationProductId) : ''}
                        onChange={(event) =>
                          setOrganizationProductId(Number(event.target.value))
                        }
                        className={FIELD_SELECT_CLASS}
                      >
                        <option value="">Select</option>
                        {products.map((product) => (
                          <option key={product.id} value={product.id}>
                            {product.productName}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="mb-1 block text-[13px] text-[#686868]">Quantity</label>
                      <input
                        type="number"
                        min={0}
                        value={quantity}
                        onChange={(event) => setQuantity(event.target.value)}
                        placeholder="Enter quantity"
                        className={FIELD_INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[13px] text-[#686868]">Unit</label>
                      <input
                        type="text"
                        value={editUnitLabel}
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
                      value={unitCost}
                      onChange={(event) => setUnitCost(event.target.value)}
                      placeholder="Enter cost"
                      className={FIELD_INPUT_CLASS}
                    />
                  </div>
                </>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="mt-6 flex gap-3 px-6">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="flex-1 rounded-[12px] border border-[#e4e4e6] bg-white px-4 py-2.5 text-[14px] font-medium text-[#686868] hover:bg-[#fafafa] disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void handleSave()}
            disabled={isSubmitting}
            className="flex-1 rounded-[12px] border border-[#059669] bg-[#059669] px-4 py-2.5 text-[14px] font-medium text-white hover:bg-[#047857] disabled:opacity-50"
          >
            {getSubmitLabel(isAddMode, isSubmitting)}
          </button>
        </div>
      </div>
    </Modal>
  );
};

export default DefineInputStructureModal;
