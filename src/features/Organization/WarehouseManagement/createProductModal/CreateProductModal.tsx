import { Box, Loader2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';

import StepProductBasicDetails from './steps/StepProductBasicDetails';
import StepProductDescription from './steps/StepProductDescription';
import StepProductUnitConfig from './steps/StepProductUnitConfig';
import { useCreateProductWizardForm } from './useCreateProductWizardForm';
import { validateCreateProductWizardStep } from './validateCreateProductWizardStep';

import { Create_Product_Icon } from '@/components/iconSvgs';
import Drawer from '@/components/ui/Drawer';
import {
  createProduct,
  editProduct,
  getOrganizationProductCategories,
  getProductDetails,
} from '@/services/organization';
import {
  buildCreateProductPayload,
  mapProductDetailToWizardForm,
  normalizeProductCategoryLovRows,
  type NormalizedProductCategoryOption,
} from '@/utils/warehouseProducts';

export interface CreateProductModalProps {
  isOpen: boolean;
  onClose: () => void;
  businessCode: string;
  mode?: 'create' | 'edit';
  productId?: number;
  onSuccess: () => void;
}

const CreateProductModal = ({
  isOpen,
  onClose,
  businessCode,
  mode = 'create',
  productId,
  onSuccess,
}: CreateProductModalProps) => {
  const { step, setStep, form, patchForm, setForm, resetWizard } = useCreateProductWizardForm();
  const [categoryOptions, setCategoryOptions] = useState<NormalizedProductCategoryOption[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isEditMode = mode === 'edit' && productId != null && productId > 0;

  const loadCategories = useCallback(async (): Promise<void> => {
    if (!businessCode.trim()) {
      setCategoryOptions([]);
      return;
    }
    setCategoriesLoading(true);
    try {
      const res = await getOrganizationProductCategories({ businessCode });
      const rows = Array.isArray(res.data) ? res.data : [];
      setCategoryOptions(normalizeProductCategoryLovRows(rows));
    } catch (e) {
      console.error('getOrganizationProductCategories failed', e);
      setCategoryOptions([]);
    } finally {
      setCategoriesLoading(false);
    }
  }, [businessCode]);

  const loadProductForEdit = useCallback(async (): Promise<void> => {
    if (!isEditMode || !businessCode.trim() || productId == null) {
      return;
    }
    setDetailLoading(true);
    try {
      const res = await getProductDetails({ businessCode, id: productId });
      if (!res.succeeded || res.data == null) {
        toast.error(res.message.trim() !== '' ? res.message : 'Unable to load product.');
        return;
      }
      setForm(mapProductDetailToWizardForm(res.data));
      setStep(1);
    } catch (e) {
      console.error('getProductDetails failed', e);
      toast.error('Unable to load product for editing.');
    } finally {
      setDetailLoading(false);
    }
  }, [businessCode, isEditMode, productId, setForm, setStep]);

  useEffect(() => {
    if (!isOpen) return;
    void loadCategories();
    if (isEditMode) {
      void loadProductForEdit();
    }
  }, [isOpen, isEditMode, loadCategories, loadProductForEdit]);

  useEffect(() => {
    if (!isOpen) {
      resetWizard();
    }
  }, [isOpen, resetWizard]);

  const handleClose = (): void => {
    if (isSubmitting) return;
    onClose();
  };

  const handleBack = (): void => {
    if (step > 1) {
      setStep((s) => (s - 1) as 1 | 2 | 3);
    }
  };

  const handleContinue = (): void => {
    if (!validateCreateProductWizardStep(step, form)) {
      return;
    }
    if (step < 3) {
      setStep((s) => (s + 1) as 1 | 2 | 3);
    }
  };

  const handleSubmit = async (): Promise<void> => {
    if (!validateCreateProductWizardStep(3, form)) {
      return;
    }
    if (!form.productCategoryId || form.productCategoryId <= 0) {
      toast.error('Please select a category.');
      return;
    }
    setIsSubmitting(true);
    try {
      const payload = buildCreateProductPayload(form, form.productCategoryId);
      const result = isEditMode
        ? await editProduct({ businessCode, id: productId }, payload)
        : await createProduct({ businessCode }, payload);
      if (!result.succeeded) {
        toast.error(
          result.message.trim() !== ''
            ? result.message
            : isEditMode
              ? 'Update failed.'
              : 'Could not create product.',
        );
        return;
      }
      toast.success(
        isEditMode
          ? result.message.trim() !== ''
            ? result.message
            : 'Product updated successfully.'
          : result.message.trim() !== ''
            ? result.message
            : 'Product Created Successfully. This product is now available when creating input financing packages.',
      );
      onClose();
      onSuccess();
    } catch (e) {
      console.error(isEditMode ? 'editProduct failed' : 'createProduct failed', e);
      toast.error('Request failed. Try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const title = isEditMode ? 'Edit Input Product' : 'Create New Input Product';
  const subtitle = isEditMode
    ? 'Update this product in your input library.'
    : 'Add a product to your input library. Active products here can be selected for financing packages.';

  const primaryLabel =
    step === 3
      ? isSubmitting
        ? 'Saving…'
        : isEditMode
          ? 'Save changes'
          : 'Save Product'
      : 'Continue';

  const showBack = step > 1;

  return (
    <Drawer isOpen={isOpen} onClose={handleClose}>
      <div className="flex h-full flex-col pb-8">
        <div className="mb-4 flex flex-col items-center gap-2 px-6 text-center">
          <div className="flex items-center justify-center">
            <Create_Product_Icon />
          </div>
          <h2 className="text-[20px] font-semibold text-[#1e1e1e]">{title}</h2>
          <p className="text-[14px] text-[#686868]">{subtitle}</p>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto border-y border-[#EFEFF3] bg-[#fcfcfc] p-6">
          {detailLoading ? (
            <div className="flex items-center justify-center gap-2 py-12 text-[13px] text-[#686868]">
              <Loader2 className="h-5 w-5 animate-spin" />
              Loading product…
            </div>
          ) : (
            <>
              {step === 1 ? (
                <StepProductBasicDetails
                  productName={form.productName}
                  onProductNameChange={(v) => patchForm({ productName: v })}
                  productCode={form.productCode}
                  onProductCodeChange={(v) => patchForm({ productCode: v })}
                  productCategoryId={form.productCategoryId}
                  onProductCategoryIdChange={(id) => patchForm({ productCategoryId: id })}
                  categoryOptions={categoryOptions}
                  categoriesLoading={categoriesLoading}
                  season={form.season}
                  onSeasonChange={(v) => patchForm({ season: v })}
                />
              ) : null}
              {step === 2 ? (
                <StepProductUnitConfig
                  unitType={form.unitType}
                  onUnitTypeChange={(v) => patchForm({ unitType: v })}
                  minimumOrderQuantity={form.minimumOrderQuantity}
                  onMinimumOrderQuantityChange={(v) =>
                    patchForm({ minimumOrderQuantity: v })
                  }
                  maximumOrderQuantity={form.maximumOrderQuantity}
                  onMaximumOrderQuantityChange={(v) =>
                    patchForm({ maximumOrderQuantity: v })
                  }
                />
              ) : null}
              {step === 3 ? (
                <StepProductDescription
                  description={form.description}
                  onDescriptionChange={(v) => patchForm({ description: v })}
                />
              ) : null}
            </>
          )}
        </div>

        <div className="flex gap-3 px-6 pt-6">
          {showBack ? (
            <button
              type="button"
              onClick={handleBack}
              disabled={isSubmitting || detailLoading}
              className="flex-1 rounded-[12px] border border-[#e4e4e6] bg-white py-3 text-[14px] font-medium text-[#686868] hover:bg-[#f1f1f3] disabled:cursor-not-allowed disabled:opacity-50"
            >
              Go back
            </button>
          ) : (
            <button
              type="button"
              onClick={handleClose}
              disabled={isSubmitting}
              className="flex-1 rounded-[12px] border border-[#e4e4e6] bg-white py-3 text-[14px] font-medium text-[#686868] hover:bg-[#f1f1f3] disabled:cursor-not-allowed disabled:opacity-50"
            >
              Cancel
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              if (step === 3) {
                void handleSubmit();
              } else {
                handleContinue();
              }
            }}
            disabled={isSubmitting || detailLoading || categoriesLoading}
            className="flex flex-1 items-center justify-center gap-2 rounded-[12px] bg-[#059669] py-3 text-[14px] font-medium text-white shadow-[0px_1px_2px_0px_rgba(12,156,111,0.48)] hover:bg-[#047857] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {primaryLabel}
          </button>
        </div>
      </div>
    </Drawer>
  );
};

export default CreateProductModal;
