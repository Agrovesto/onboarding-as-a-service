import { Box, Loader2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';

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
  /** Existing package input being edited. When null, the modal adds a new input. */
  inputRow: PackageInputRow | null;
  onSuccess: () => void;
}

const FIELD_SELECT_CLASS =
  'w-full appearance-none rounded-[10px] border border-[#e4e4e6] bg-white px-3 py-2 text-[14px] text-[#1e1e1e] outline-none focus:border-[#059669]';

const FIELD_INPUT_CLASS =
  'w-full rounded-[10px] border border-[#e4e4e6] bg-white px-3 py-2 text-[14px] text-[#1e1e1e] outline-none focus:border-[#059669]';

/**
 * Modal for editing a package input structure (product, quantity, unit cost).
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
  const [structureMode, setStructureMode] = useState<InputStructureMode>('physical');
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [productsLoading, setProductsLoading] = useState<boolean>(false);
  const [organizationProductId, setOrganizationProductId] = useState<number>(0);
  const [quantity, setQuantity] = useState<string>('');
  const [unitCost, setUnitCost] = useState<string>('');
  const [amount, setAmount] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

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

  useEffect(() => {
    if (!isOpen) return;
    if (inputRow == null) {
      setStructureMode('physical');
      setOrganizationProductId(0);
      setQuantity('');
      setUnitCost('');
      setAmount('');
      return;
    }
    setOrganizationProductId(inputRow.organizationProductId);
    setQuantity(String(inputRow.quantity));
    setUnitCost(String(inputRow.unitCost));
    setAmount(String(inputRow.totalCost));
    setStructureMode(inputRow.inputType.toLowerCase().includes('monet') ? 'monetary' : 'physical');
  }, [isOpen, inputRow]);

  const selectedProduct = useMemo(
    () => products.find((product) => product.id === organizationProductId) ?? null,
    [products, organizationProductId],
  );

  const unitLabel =
    selectedProduct != null && selectedProduct.unitType.trim() !== ''
      ? selectedProduct.unitType
      : '—';

  const getSaveButtonLabel = (): string => {
    if (isAddMode) {
      return isSubmitting ? 'Adding...' : 'Add Input';
    }
    return isSubmitting ? 'Saving...' : 'Save Changes';
  };

  /**
   * Persists the input structure, adding a new package input when no existing
   * row is being edited and updating the existing input otherwise.
   *
   * @param payload - Product, quantity, and unit cost to persist.
   * @returns The standard action response from the backend.
   */
  const persistInput = (payload: ChangePackageInputPayload) => {
    if (inputRow == null) {
      return addInputToPackage({ businessCode: businessCode as string }, packageId, payload);
    }
    return changeInputPackage(
      { businessCode: businessCode as string },
      packageId,
      inputRow.inputId,
      payload,
    );
  };

  const handleSave = async (): Promise<void> => {
    if (!businessCode) return;

    const parsedQuantity = Number(quantity);
    const parsedUnitCost = Number(unitCost);
    const parsedAmount = Number(amount);
    const unitOfMeasure = selectedProduct?.unitType.trim() ?? '';

    let payload: ChangePackageInputPayload;

    if (inputRow != null && structureMode === 'monetary') {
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
      const response = await persistInput(payload);
      if (!response.succeeded) {
        toast.error(
          response.message ||
            (isAddMode ? 'Failed to add package input.' : 'Failed to save input structure.'),
        );
        return;
      }
      toast.success(
        response.message || (isAddMode ? 'Input added to package.' : 'Input structure updated.'),
      );
      onSuccess();
      onClose();
    } catch (error) {
      console.error('Failed to save package input', error);
      toast.error(
        getApiErrorMessage(
          error,
          isAddMode ? 'Failed to add package input.' : 'Failed to save input structure.',
        ),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} width="539px">
      <div className="px-6 pb-6 pt-4">
        <div className="mb-6 flex flex-col items-center gap-2 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-[12px] border border-[#d1fae5] bg-[#ecfdf5]">
            <Box className="h-6 w-6 text-[#059669]" />
          </div>
          <h2 className="text-[18px] font-semibold text-[#1e1e1e]">
            {isAddMode ? 'Add Input to Package' : 'Define Input Structure'}
          </h2>
          <p className="text-[13px] text-[#686868]">
            Select the agricultural inputs included in this financing package. Specify quantities
            and unit costs.
          </p>
        </div>

        <div className="space-y-4 border-y border-[#efeff3] bg-[#fcfcfc] py-6">
          <p className="text-[14px] font-medium text-[#1e1e1e]">Input Structure</p>

          {!isAddMode ? (
            <div className="flex rounded-[12px] border border-[#E9E9E9] bg-[#f7f7f7] p-1">
              <button
                type="button"
                onClick={() => setStructureMode('physical')}
                className={`flex-1 rounded-[10px] px-4 py-2 text-[14px] font-medium ${
                  structureMode === 'physical'
                    ? 'bg-white text-[#1e1e1e] shadow-sm'
                    : 'text-[#686868]'
                }`}
              >
                Physical
              </button>
              <button
                type="button"
                onClick={() => setStructureMode('monetary')}
                className={`flex-1 rounded-[10px] px-4 py-2 text-[14px] font-medium ${
                  structureMode === 'monetary'
                    ? 'bg-white text-[#1e1e1e] shadow-sm'
                    : 'text-[#686868]'
                }`}
              >
                Monetarily
              </button>
            </div>
          ) : null}

          {!isAddMode && structureMode === 'monetary' ? (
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
                    onChange={(event) => setOrganizationProductId(Number(event.target.value))}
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
                    value={unitLabel}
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
        </div>

        <div className="mt-6 flex gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="flex-1 rounded-[12px] border border-[#e4e4e6] bg-white px-4 py-2.5 text-[14px] font-medium text-[#686868] hover:bg-[#fafafa] disabled:opacity-50"
          >
            Go back
          </button>
          <button
            type="button"
            onClick={() => void handleSave()}
            disabled={isSubmitting}
            className="flex-1 rounded-[12px] border border-[#059669] bg-[#059669] px-4 py-2.5 text-[14px] font-medium text-white hover:bg-[#047857] disabled:opacity-50"
          >
            {getSaveButtonLabel()}
          </button>
        </div>
      </div>
    </Modal>
  );
};

export default DefineInputStructureModal;
