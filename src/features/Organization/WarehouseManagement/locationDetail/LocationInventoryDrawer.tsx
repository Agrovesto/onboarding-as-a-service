import { Loader2, PencilLine } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import toast from 'react-hot-toast';

import { Location_Inventory_Icon } from '@/components/iconSvgs';
import Drawer from '@/components/ui/Drawer';
import {
  addLocationInventory,
  getProducts,
  updateLocationInventory,
} from '@/services/organization';
import type {
  AddLocationInventoryPayload,
  GetLocationInventoryResponse,
} from '@/services/organization/type';
import {
  formatInventoryReviewDate,
  INVENTORY_FIELD_INPUT_CLASS,
  INVENTORY_FIELD_SELECT_CLASS,
  INVENTORY_OWNER_OPTIONS,
  INVENTORY_QUALITY_GRADES,
  INVENTORY_QUANTITY_TYPE_OPTIONS,
  mapInventoryOwnerToSelectValue,
} from '@/utils/warehouseInventoryForm';

export type LocationInventoryDrawerMode = 'add' | 'edit';

type InventoryRow = GetLocationInventoryResponse['data'][number];
type CatalogProduct = Awaited<ReturnType<typeof getProducts>>['data'][number];

const PRODUCTS_PAGE_SIZE = 100;

export interface LocationInventoryDrawerProps {
  mode: LocationInventoryDrawerMode;
  isOpen: boolean;
  onClose: () => void;
  businessCode: string;
  locationId: number;
  /** Required when `mode === 'edit'`. */
  initialRow?: InventoryRow | null;
  onSuccess: () => Promise<void>;
}

/**
 * Loads all active organization products by paging `getProducts` until the last page.
 *
 * @param businessCode - Organization business code for the API.
 * @returns Merged product rows; empty array on failure or when none exist.
 */
async function fetchAllCatalogProducts(businessCode: string): Promise<CatalogProduct[]> {
  const merged: CatalogProduct[] = [];
  let pageNumber = 1;
  let totalPages = 1;
  const maxPages = 50;

  while (pageNumber <= totalPages && pageNumber <= maxPages) {
    const res = await getProducts({
      businessCode,
      pageNumber,
      pageSize: PRODUCTS_PAGE_SIZE,
    });
    const chunk = Array.isArray(res.data) ? res.data : [];
    if (!res.succeeded) {
      break;
    }
    merged.push(...chunk);
    totalPages =
      typeof res.totalPages === 'number' && res.totalPages > 0 ? res.totalPages : 1;
    if (chunk.length === 0) {
      break;
    }
    pageNumber += 1;
  }

  return merged;
}

const LocationInventoryDrawer = ({
  mode,
  isOpen,
  onClose,
  businessCode,
  locationId,
  initialRow,
  onSuccess,
}: LocationInventoryDrawerProps) => {
  const [step, setStep] = useState<1 | 2>(1);
  const [catalogProductId, setCatalogProductId] = useState<number | null>(null);
  const [products, setProducts] = useState<CatalogProduct[]>([]);
  const [productsLoading, setProductsLoading] = useState(false);
  const [batchNumber, setBatchNumber] = useState('');
  const [inventoryOwner, setInventoryOwner] = useState<string>(
    INVENTORY_OWNER_OPTIONS[0].value,
  );
  const [quantity, setQuantity] = useState('');
  const [quantityType, setQuantityType] = useState<string>(
    INVENTORY_QUANTITY_TYPE_OPTIONS[0].value,
  );
  const [storageDate, setStorageDate] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [qualityGrade, setQualityGrade] = useState<string>(INVENTORY_QUALITY_GRADES[0]);
  /** Optional notes; shown and submitted only when adding inventory. */
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const resetFormForMode = useCallback((): void => {
    setStep(1);
    setCatalogProductId(null);
    setBatchNumber('');
    setInventoryOwner(INVENTORY_OWNER_OPTIONS[0].value);
    setQuantity('');
    setQuantityType(INVENTORY_QUANTITY_TYPE_OPTIONS[0].value);
    setStorageDate('');
    setExpiryDate('');
    setQualityGrade(INVENTORY_QUALITY_GRADES[0]);
    setDescription('');
  }, []);

  const applyEditRow = useCallback((row: InventoryRow): void => {
    setStep(1);
    setCatalogProductId(null);
    setBatchNumber(row.batchNumber);
    setInventoryOwner(mapInventoryOwnerToSelectValue(row.inventoryOwner));
    setQuantity(String(row.quantity));
    setQuantityType(row.quantityType);
    const sd = row.storageDate.trim();
    const ed = row.expiryDate.trim();
    setStorageDate(sd.length >= 10 ? sd.slice(0, 10) : sd);
    setExpiryDate(ed.length >= 10 ? ed.slice(0, 10) : ed);
    const qg = row.qualityGrade.trim();
    setQualityGrade(qg !== '' ? qg : INVENTORY_QUALITY_GRADES[0]);
    setDescription('');
  }, []);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    if (mode === 'add') {
      resetFormForMode();
      return;
    }
    if (initialRow) {
      applyEditRow(initialRow);
    }
  }, [isOpen, mode, initialRow, resetFormForMode, applyEditRow]);

  useEffect(() => {
    if (!isOpen || mode !== 'add' || !businessCode.trim()) {
      return;
    }
    let cancelled = false;
    const run = async (): Promise<void> => {
      setProductsLoading(true);
      try {
        const list = await fetchAllCatalogProducts(businessCode);
        if (!cancelled) {
          setProducts(list.filter((p) => p.isActive !== false));
        }
      } catch (e) {
        console.error('getProducts failed', e);
        if (!cancelled) {
          setProducts([]);
          toast.error('Could not load products.');
        }
      } finally {
        if (!cancelled) {
          setProductsLoading(false);
        }
      }
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [isOpen, mode, businessCode]);

  const selectedProduct = useMemo(
    () => products.find((p) => p.id === catalogProductId) ?? null,
    [products, catalogProductId],
  );

  const quantityTypeSelectOptions = useMemo((): Array<{ value: string; label: string }> => {
    const base: Array<{ value: string; label: string }> = INVENTORY_QUANTITY_TYPE_OPTIONS.map(
      (o) => ({ value: o.value, label: o.label }),
    );
    if (quantityType.trim() !== '' && !base.some((o) => o.value === quantityType)) {
      base.push({ value: quantityType, label: quantityType });
    }
    return base;
  }, [quantityType]);

  const qualityGradeSelectOptions = useMemo((): string[] => {
    const base = [...INVENTORY_QUALITY_GRADES] as string[];
    if (qualityGrade.trim() !== '' && !base.includes(qualityGrade)) {
      base.push(qualityGrade);
    }
    return base;
  }, [qualityGrade]);

  const skuReviewLabel = useMemo(() => {
    if (mode === 'edit' && initialRow) {
      const code = initialRow.productCode.trim();
      return code === '' ? '—' : code;
    }
    if (selectedProduct == null) {
      return '—';
    }
    const code = selectedProduct.productCode.trim();
    return code === '' ? '—' : code;
  }, [mode, initialRow, selectedProduct]);

  const isStepOneValid = useMemo((): boolean => {
    if (mode === 'add' && catalogProductId == null) {
      return false;
    }
    if (!batchNumber.trim()) {
      return false;
    }
    const qty = Number(quantity);
    if (!Number.isFinite(qty) || qty < 0) {
      return false;
    }
    if (!storageDate.trim() || !expiryDate.trim()) {
      return false;
    }
    if (!qualityGrade.trim()) {
      return false;
    }
    return true;
  }, [mode, catalogProductId, batchNumber, quantity, storageDate, expiryDate, qualityGrade]);

  const buildPayload = useCallback((): AddLocationInventoryPayload | null => {
    const qty = Number(quantity);
    if (!Number.isFinite(qty)) {
      return null;
    }
    if (mode === 'add' && catalogProductId == null) {
      return null;
    }
    if (mode === 'edit' && !initialRow) {
      return null;
    }
    const productId =
      mode === 'add' ? (catalogProductId as number) : (initialRow as InventoryRow).id;
    return {
      productId,
      batchNumber: batchNumber.trim(),
      inventoryOwner: inventoryOwner.trim(),
      quantity: qty,
      quantityType: quantityType.trim(),
      description: mode === 'add' ? description.trim() : '',
      storageDate: storageDate.trim(),
      expiryDate: expiryDate.trim(),
      qualityGrade: qualityGrade.trim(),
    };
  }, [
    mode,
    catalogProductId,
    initialRow,
    batchNumber,
    inventoryOwner,
    quantity,
    quantityType,
    description,
    storageDate,
    expiryDate,
    qualityGrade,
  ]);

  const handleContinue = (): void => {
    if (!isStepOneValid) {
      toast.error('Please complete all required fields.');
      return;
    }
    setStep(2);
  };

  const handleSubmit = async (): Promise<void> => {
    if (!businessCode.trim()) {
      return;
    }
    const payload = buildPayload();
    if (!payload) {
      toast.error('Invalid form data.');
      return;
    }
    setIsSubmitting(true);
    try {
      let res;
      if (mode === 'add') {
        res = await addLocationInventory({ businessCode, id: locationId }, payload);
      } else {
        const inventoryId = initialRow?.id ?? 0;
        if (!Number.isFinite(inventoryId) || inventoryId <= 0) {
          toast.error('Missing inventory record id.');
          setIsSubmitting(false);
          return;
        }
        res = await updateLocationInventory(
          { businessCode, id: inventoryId },
          payload,
        );
      }
      if (!res.succeeded) {
        const errMsg = res.message.trim();
        toast.error(errMsg !== '' ? errMsg : 'Request failed.');
        return;
      }
      const okMsg = res.message.trim();
      const fallbackSuccess =
        mode === 'add' ? 'Inventory added.' : 'Inventory updated.';
      toast.success(okMsg !== '' ? okMsg : fallbackSuccess);
      onClose();
      await onSuccess();
    } catch (e) {
      console.error(e);
      toast.error(mode === 'add' ? 'Add failed.' : 'Update failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const title = mode === 'add' ? 'Add Inventory' : 'Edit Inventory';
  const primaryFinalLabel =
    mode === 'add' ? 'Add Inventory' : 'Save changes';

  const renderSkuCommodityInput = (): ReactNode => {
    if (mode === 'add') {
      if (productsLoading) {
        return (
          <div className="flex items-center gap-2 rounded-[10px] border border-[#e4e4e6] px-3 py-2 text-[14px] text-[#686868]">
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading products…
          </div>
        );
      }
      return (
        <select
          value={catalogProductId != null ? String(catalogProductId) : ''}
          onChange={(e) => {
            const v = e.target.value;
            setCatalogProductId(v === '' ? null : Number(v));
          }}
          className={INVENTORY_FIELD_SELECT_CLASS}
        >
          <option value="">Select</option>
          {products.map((p) => (
            <option key={p.id} value={String(p.id)}>
              {p.productCode} — {p.productName}
            </option>
          ))}
        </select>
      );
    }
    if (initialRow == null) {
      return (
        <input
          readOnly
          value=""
          className={`${INVENTORY_FIELD_INPUT_CLASS} bg-[#fafafa] text-[#686868]`}
        />
      );
    }
    return (
      <input
        readOnly
        value={initialRow.productCode}
        className={`${INVENTORY_FIELD_INPUT_CLASS} bg-[#fafafa] text-[#686868]`}
      />
    );
  };

  if (mode === 'edit' && !initialRow) {
    return null;
  }

  return (
    <Drawer isOpen={isOpen} onClose={onClose}>
      <div className="flex h-full flex-col  pb-8">
        <div className="mb-4 flex flex-col items-center gap-2 text-center px-6">
          <div className="mx-auto mb-3 flex items-center justify-center">
            <Location_Inventory_Icon />
          </div>
          <h2 className="text-[18px] font-semibold text-[#1e1e1e]">{title}</h2>
          <p className="mt-1 text-[13px] leading-relaxed text-[#686868]">
            Record a new inventory batch in this warehouse.
          </p>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-6 bg-[#fcfcfc] border-y border-[#EFEFF3]">
          {step === 1 ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block text-[13px] sm:col-span-1">
                  <span className="mb-1 block text-[#686868]">SKU / Commodity Code</span>
                  {renderSkuCommodityInput()}
                </label>
                <label className="block text-[13px] sm:col-span-1">
                  <span className="mb-1 block text-[#686868]">Batch Number</span>
                  <input
                    value={batchNumber}
                    onChange={(e) => setBatchNumber(e.target.value)}
                    placeholder="Enter Unique ID"
                    className={INVENTORY_FIELD_INPUT_CLASS}
                  />
                </label>
              </div>

              <label className="block text-[13px]">
                <span className="mb-1 block text-[#686868]">Owner</span>
                <select
                  value={inventoryOwner}
                  onChange={(e) => setInventoryOwner(e.target.value)}
                  className={INVENTORY_FIELD_SELECT_CLASS}
                >
                  {INVENTORY_OWNER_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-[13px]">
                <span className="mb-1 block text-[#686868]">Quantity</span>
                <div className="flex overflow-hidden rounded-[10px] border border-[#e4e4e6] focus-within:border-[#059669]">
                  <input
                    type="text"
                    inputMode="decimal"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    className="min-w-0 flex-1 border-0 px-3 py-2 text-[14px] outline-none"
                    placeholder="0"
                  />
                  <div className="w-px shrink-0 bg-[#e4e4e6]" aria-hidden />
                  <select
                    value={quantityType}
                    onChange={(e) => setQuantityType(e.target.value)}
                    className="shrink-0 border-0 bg-white py-2 pl-2 pr-8 text-[14px] outline-none"
                  >
                    {quantityTypeSelectOptions.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </div>
              </label>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block text-[13px]">
                  <span className="mb-1 block text-[#686868]">Storage Date</span>
                  <input
                    type="date"
                    value={storageDate}
                    onChange={(e) => setStorageDate(e.target.value)}
                    className={INVENTORY_FIELD_INPUT_CLASS}
                  />
                </label>
                <label className="block text-[13px]">
                  <span className="mb-1 block text-[#686868]">Expiry Date</span>
                  <input
                    type="date"
                    value={expiryDate}
                    onChange={(e) => setExpiryDate(e.target.value)}
                    className={INVENTORY_FIELD_INPUT_CLASS}
                  />
                </label>
              </div>

              <label className="block text-[13px]">
                <span className="mb-1 block text-[#686868]">Quality Grade</span>
                <select
                  value={qualityGrade}
                  onChange={(e) => setQualityGrade(e.target.value)}
                  className={INVENTORY_FIELD_SELECT_CLASS}
                >
                  {qualityGradeSelectOptions.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </label>

              {mode === 'add' ? (
                <label className="block text-[13px]">
                  <span className="mb-1 block text-[#686868]">Description</span>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    rows={4}
                    placeholder="Optional notes about this batch"
                    className={`${INVENTORY_FIELD_INPUT_CLASS} min-h-[100px] resize-y`}
                  />
                </label>
              ) : null}
            </div>
          ) : (
            <div className="rounded-[12px] border border-[#e4e4e6] bg-[#fafafa] p-4">
              <div className="mb-3 flex items-center justify-between gap-2">
                <span className="text-[14px] font-semibold text-[#1e1e1e]">Inventory Details</span>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="rounded-[8px] p-1.5 text-[#059669] hover:bg-[#ecfdf5]"
                  aria-label="Edit form"
                >
                  <PencilLine className="h-5 w-5" />
                </button>
              </div>
              <dl className="space-y-3 text-[13px]">
                <div className="flex justify-between gap-4">
                  <dt className="text-[#686868]">SKU / Commodity Code</dt>
                  <dd className="text-right font-medium text-[#1e1e1e]">{skuReviewLabel}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-[#686868]">Batch Number</dt>
                  <dd className="text-right font-medium text-[#1e1e1e]">{batchNumber.trim() || '—'}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-[#686868]">Owner</dt>
                  <dd className="text-right font-medium text-[#1e1e1e]">{inventoryOwner || '—'}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-[#686868]">Quantity</dt>
                  <dd className="text-right font-medium text-[#1e1e1e]">
                    {quantity.trim() !== '' ? Number(quantity).toLocaleString('en-NG') : '—'}{' '}
                    {quantityType}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-[#686868]">Storage Date</dt>
                  <dd className="text-right font-medium text-[#1e1e1e]">
                    {formatInventoryReviewDate(storageDate)}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-[#686868]">Expiry Date</dt>
                  <dd className="text-right font-medium text-[#1e1e1e]">
                    {formatInventoryReviewDate(expiryDate)}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-[#686868]">Quality Grade</dt>
                  <dd className="text-right font-medium text-[#1e1e1e]">{qualityGrade || '—'}</dd>
                </div>
                {mode === 'add' ? (
                  <div className="flex justify-between gap-4">
                    <dt className="shrink-0 text-[#686868]">Description</dt>
                    <dd className="max-w-[65%] text-right font-medium text-[#1e1e1e] break-words">
                      {description.trim() !== '' ? description.trim() : '—'}
                    </dd>
                  </div>
                ) : null}
              </dl>
            </div>
          )}
        </div>

        <div className="shrink-0 border-t border-[#EFEFF3] pt-4 px-6">
          {step === 1 ? (
            <div className="flex gap-3">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 rounded-[14px] border border-[#e4e4e6] py-3 text-[14px] font-medium text-[#686868] hover:bg-[#fafafa]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!isStepOneValid}
                onClick={handleContinue}
                className="flex-1 rounded-[14px] bg-[#059669] py-3 text-[14px] font-medium text-white hover:bg-[#047857] disabled:cursor-not-allowed disabled:opacity-50"
              >
                Continue
              </button>
            </div>
          ) : (
            <div className="flex gap-3">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 rounded-[14px] border border-[#e4e4e6] py-3 text-[14px] font-medium text-[#686868] hover:bg-[#fafafa]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => void handleSubmit()}
                className="flex-1 rounded-[14px] bg-[#059669] py-3 text-[14px] font-medium text-white hover:bg-[#047857] disabled:opacity-50"
              >
                {isSubmitting ? 'Saving…' : primaryFinalLabel}
              </button>
            </div>
          )}
        </div>
      </div>
    </Drawer>
  );
};

export default LocationInventoryDrawer;
