import { Loader2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';

import { buildCreatePackagePayload } from './buildCreatePackagePayload';
import { buildEditPackageForm } from './buildEditPackageForm';
import { validateCreatePackageStep, type CreatePackageFormState } from './createPackageTypes';
import StepBasicDetails, { type FinancingCategoryOption } from './steps/StepBasicDetails';
import StepFinancialTerms from './steps/StepFinancialTerms';
import StepInputStructure from './steps/StepInputStructure';
import StepReview from './steps/StepReview';
import { useCreatePackageForm } from './useCreatePackageForm';

import Drawer from '@/components/ui/Drawer';
import { useAppSelector } from '@/hooks';
import { getProducts } from '@/services/organization';
import { createInputPackage, getInputPackageById, updateInputPackage } from '@/services/organization/input-financing/inputfinancing.service';
import type { GetPackagesDetailsResponse } from '@/services/organization/input-financing/inputfinancing.service.types';
import type { GetProductsResponse } from '@/services/organization/type';
import { sharedApis } from '@/services/shared';
import type { WalletProvider } from '@/services/shared/type';
import { selectBusinessCode } from '@/states/slices/businessReducer';
import { getApiErrorMessage } from '@/utils/getApiErrorMessage';


type ProductRow = GetProductsResponse['data'][number];

export interface CreatePackageDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  mode?: 'create' | 'edit';
  packageId?: number;
}

const STEP_HEADERS: Record<number, { title: string; subtitle: string }> = {
  1: {
    title: 'Package Information',
    subtitle:
      'Define the structure and financial terms of this input financing package',
  },
  2: {
    title: 'Define Input Structure',
    subtitle:
      'Select the agricultural inputs included in this financing package. Specify quantities and unit costs.',
  },
  3: {
    title: 'Financial Terms',
    subtitle:
      'Define the total financing value, commitment requirements, repayment model, duration, and risk classification',
  },
  4: {
    title: 'Review & Activate',
    subtitle: 'Review the configured package details before saving and activating.',
  },
};

/**
 * Returns true when the selected financing category is Crop.
 *
 * @param categoryOptions - Loaded financing category options
 * @param categoryId - Selected category id
 * @returns Whether the selected category represents Crop financing
 */
function isCropFinancingCategory(
  categoryOptions: FinancingCategoryOption[],
  categoryId: number,
): boolean {
  if (!categoryId || categoryId <= 0) {
    return false;
  }
  const selected = categoryOptions.find((option) => option.id === categoryId);
  return selected?.label.trim().toLowerCase() === 'crop';
}

/**
 * Categories that use the category name itself as `inputTarget` (Package Target).
 */
const CATEGORY_DERIVED_INPUT_TARGETS = new Set(['livestock', 'equipment', 'mixed']);

/**
 * Resolves the selected financing category option.
 *
 * @param categoryOptions - Loaded financing category options
 * @param categoryId - Selected category id
 * @returns Matching option, or undefined
 */
function findFinancingCategoryOption(
  categoryOptions: FinancingCategoryOption[],
  categoryId: number,
): FinancingCategoryOption | undefined {
  if (!categoryId || categoryId <= 0) {
    return undefined;
  }
  return categoryOptions.find((option) => option.id === categoryId);
}

/**
 * Returns true when Package Target should be derived from the category label
 * (Livestock, Equipment, Mixed) instead of a crop picker / free-text field.
 *
 * @param categoryLabel - Financing category display name
 * @returns Whether `inputTarget` should equal the category name string
 */
function isCategoryDerivedInputTarget(categoryLabel: string): boolean {
  return CATEGORY_DERIVED_INPUT_TARGETS.has(categoryLabel.trim().toLowerCase());
}

/**
 * Builds form patches for `inputTarget` when the financing category changes.
 *
 * Crop → clear target so the user picks a crop.
 * Livestock / Equipment / Mixed → set `inputTarget` to the category name string.
 * Other → clear and let the free-text Package Target field collect a value.
 *
 * @param categoryOptions - Loaded financing category options
 * @param categoryId - Newly selected category id
 * @returns Partial form state for `inputTarget` / `customInputTarget`
 */
function resolveInputTargetPatchForCategory(
  categoryOptions: FinancingCategoryOption[],
  categoryId: number,
): Pick<CreatePackageFormState, 'inputTarget' | 'customInputTarget'> {
  const selected = findFinancingCategoryOption(categoryOptions, categoryId);
  const label = selected?.label.trim() ?? '';
  if (isCategoryDerivedInputTarget(label)) {
    return { inputTarget: label, customInputTarget: '' };
  }
  return { inputTarget: '', customInputTarget: '' };
}

/**
 * Multi-step drawer for creating a new input financing package.
 */
const CreatePackageDrawer: React.FC<CreatePackageDrawerProps> = ({
  isOpen,
  onClose,
  onSuccess,
  mode = 'create',
  packageId,
}) => {
  const businessCode = useAppSelector(selectBusinessCode);
  const { step, setStep, form, patchForm, resetWizard, setForm } = useCreatePackageForm();
  const isEditMode = mode === 'edit' && packageId != null;

  const [categoryOptions, setCategoryOptions] = useState<FinancingCategoryOption[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState<boolean>(false);
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [productsLoading, setProductsLoading] = useState<boolean>(false);
  const [walletProviders, setWalletProviders] = useState<WalletProvider[]>([]);
  const [walletsLoading, setWalletsLoading] = useState<boolean>(false);
  const [selectedProductId, setSelectedProductId] = useState<number>(0);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [editDetailLoading, setEditDetailLoading] = useState<boolean>(false);
  const [editDetail, setEditDetail] = useState<GetPackagesDetailsResponse['data'] | null>(null);

  const header = STEP_HEADERS[step];

  const loadCategories = useCallback(async (): Promise<void> => {
    if (!businessCode) {
      setCategoryOptions([]);
      return;
    }
    setCategoriesLoading(true);
    try {
      const response = await sharedApis.getInputFinancingCategories({ businessCode });
      const rows = Array.isArray(response.data) ? response.data : [];
      setCategoryOptions(
        rows.map((row) => ({
          id: row.id,
          label: row.categoryName,
        })),
      );
    } catch (error) {
      console.error('getInputFinancingCategories failed', error);
      setCategoryOptions([]);
    } finally {
      setCategoriesLoading(false);
    }
  }, [businessCode]);

  const loadProducts = useCallback(async (): Promise<void> => {
    if (!businessCode) {
      setProducts([]);
      return;
    }
    setProductsLoading(true);
    try {
      const response = await getProducts({ businessCode });
      if (response.succeeded && Array.isArray(response.data)) {
        setProducts(response.data);
      } else {
        setProducts([]);
      }
    } catch (error) {
      console.error('getProducts failed', error);
      setProducts([]);
    } finally {
      setProductsLoading(false);
    }
  }, [businessCode]);

  const loadWalletProviders = useCallback(async (): Promise<void> => {
    if (!businessCode) {
      setWalletProviders([]);
      return;
    }
    setWalletsLoading(true);
    try {
      const response = await sharedApis.getWalletProviders({ businessCode });
      const rows = Array.isArray(response.data) ? response.data : [];
      setWalletProviders(rows.map((row) => row.walletProvider));
    } catch (error) {
      console.error('getWalletProviders failed', error);
      setWalletProviders([]);
    } finally {
      setWalletsLoading(false);
    }
  }, [businessCode]);

  useEffect(() => {
    if (!isOpen) return;
    void loadCategories();
    void loadProducts();
    void loadWalletProviders();
  }, [isOpen, loadCategories, loadProducts, loadWalletProviders]);

  useEffect(() => {
    if (!isOpen || !isEditMode || !businessCode || packageId == null) return;
    if (categoriesLoading || productsLoading || walletsLoading) return;

    setEditDetailLoading(true);
    void (async () => {
      try {
        const response = await getInputPackageById({ businessCode }, packageId);
        if (!response.succeeded || response.data == null) {
          toast.error(response.message || 'Unable to load package for editing.');
          setEditDetail(null);
          return;
        }
        setEditDetail(response.data);
      } catch (error) {
        console.error('getInputPackageById failed', error);
        toast.error('Unable to load package for editing.');
        setEditDetail(null);
      } finally {
        setEditDetailLoading(false);
      }
    })();
  }, [
    businessCode,
    categoriesLoading,
    isEditMode,
    isOpen,
    packageId,
    productsLoading,
    walletsLoading,
  ]);

  useEffect(() => {
    if (!isOpen || !isEditMode || editDetail == null) return;

    const nextForm = buildEditPackageForm(editDetail, categoryOptions, products);
    const selected = findFinancingCategoryOption(
      categoryOptions,
      nextForm.inputFinancingCategoryId,
    );
    if (selected != null && isCategoryDerivedInputTarget(selected.label)) {
      setForm({
        ...nextForm,
        inputTarget: selected.label.trim(),
        customInputTarget: '',
      });
    } else {
      setForm(nextForm);
    }
    setStep(1);
    setSelectedProductId(0);
  }, [categoryOptions, editDetail, isEditMode, isOpen, products, setForm, setSelectedProductId, setStep]);

  useEffect(() => {
    if (!isOpen) {
      resetWizard();
      setSelectedProductId(0);
      setEditDetail(null);
      setEditDetailLoading(false);
    }
  }, [isOpen, resetWizard]);

  const handleClose = (): void => {
    if (isSubmitting) return;
    onClose();
  };

  const handleBack = (): void => {
    if (step > 1) {
      setStep((current) => (current - 1) as 1 | 2 | 3 | 4);
    }
  };

  const isCropCategory = useMemo(
    () => isCropFinancingCategory(categoryOptions, form.inputFinancingCategoryId),
    [categoryOptions, form.inputFinancingCategoryId],
  );

  const usesCategoryDerivedInputTarget = useMemo((): boolean => {
    const selected = findFinancingCategoryOption(
      categoryOptions,
      form.inputFinancingCategoryId,
    );
    return selected != null && isCategoryDerivedInputTarget(selected.label);
  }, [categoryOptions, form.inputFinancingCategoryId]);

  const handleContinue = (): void => {
    if (!validateCreatePackageStep(step, form, { isCropCategory })) {
      return;
    }
    if (step < 4) {
      setStep((current) => (current + 1) as 1 | 2 | 3 | 4);
    }
  };

  const handleSubmit = async (): Promise<void> => {
    if (!businessCode) {
      toast.error('Business code is missing.');
      return;
    }
    if (!validateCreatePackageStep(3, form)) {
      return;
    }

    setIsSubmitting(true);
    const submitFailureMessage =
      isEditMode && packageId != null
        ? 'Failed to update financing package.'
        : 'Failed to create financing package.';

    try {
      const payload = buildCreatePackagePayload(form);
      const response = isEditMode && packageId != null
        ? await updateInputPackage({ businessCode }, packageId, payload)
        : await createInputPackage({ businessCode }, payload);
      if (!response.succeeded) {
        const backendMessage = response.message?.trim();
        toast.error(backendMessage !== '' && backendMessage != null ? backendMessage : submitFailureMessage);
        return;
      }
      toast.success(
        response.message?.trim() ||
        (isEditMode && packageId != null
          ? 'Financing package updated successfully.'
          : 'Financing package created successfully.'),
      );
      onClose();
      onSuccess();
    } catch (error) {
      console.error(isEditMode ? 'updateInputPackage failed' : 'createInputPackage failed', error);
      toast.error(getApiErrorMessage(error, submitFailureMessage));
    } finally {
      setIsSubmitting(false);
    }
  };

  const primaryLabel = useMemo((): string => {
    if (step === 4) {
      if (isSubmitting) return 'Saving…';
      return isEditMode ? 'Save Changes' : 'Save & Activate';
    }
    return 'Continue';
  }, [isSubmitting, isEditMode, step]);

  const showBack = step > 1;
  const isLoading = categoriesLoading || productsLoading || walletsLoading || editDetailLoading;

  return (
    <Drawer isOpen={isOpen} onClose={handleClose}>
      <div className="flex h-full flex-col pb-8">
        <div className="mb-4 flex flex-col items-center gap-2 px-6 text-center">
          <div className="flex items-center justify-center">
            <svg width="71" height="71" viewBox="0 0 71 71" fill="none" xmlns="http://www.w3.org/2000/svg">
              <g filter="url(#filter0_dd_1574_57903)">
                <rect x="7.5332" y="7.53223" width="55" height="55" rx="16" fill="white" />
                <rect x="8.0332" y="8.03223" width="54" height="54" rx="15.5" stroke="#008F62" />
                <path d="M34.0332 45.2572V36.1072L26.0332 31.4822V39.5072C26.0332 39.8739 26.1207 40.2072 26.2957 40.5072C26.4707 40.8072 26.7165 41.0489 27.0332 41.2322L34.0332 45.2572ZM36.0332 45.2572L43.0332 41.2322C43.3499 41.0489 43.5957 40.8072 43.7707 40.5072C43.9457 40.2072 44.0332 39.8739 44.0332 39.5072V31.4822L36.0332 36.1072V45.2572ZM40.0082 31.5072L42.9582 29.7822L36.0332 25.8072C35.7165 25.6239 35.3832 25.5322 35.0332 25.5322C34.6832 25.5322 34.3499 25.6239 34.0332 25.8072L32.0582 26.9322L40.0082 31.5072ZM35.0332 34.3822L38.0082 32.6822L30.0832 28.0822L27.0832 29.8072L35.0332 34.3822Z" fill="#059669" />
              </g>
              <defs>
                <filter id="filter0_dd_1574_57903" x="0.000867844" y="-0.000108719" width="70.0647" height="70.0647" filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
                  <feFlood floodOpacity="0" result="BackgroundImageFix" />
                  <feColorMatrix in="SourceAlpha" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0" result="hardAlpha" />
                  <feMorphology radius="7.53234" operator="dilate" in="SourceAlpha" result="effect1_dropShadow_1574_57903" />
                  <feOffset />
                  <feComposite in2="hardAlpha" operator="out" />
                  <feColorMatrix type="matrix" values="0 0 0 0 0.133333 0 0 0 0 1 0 0 0 0 0.725556 0 0 0 0.05 0" />
                  <feBlend mode="normal" in2="BackgroundImageFix" result="effect1_dropShadow_1574_57903" />
                  <feColorMatrix in="SourceAlpha" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0" result="hardAlpha" />
                  <feOffset />
                  <feGaussianBlur stdDeviation="2" />
                  <feComposite in2="hardAlpha" operator="out" />
                  <feColorMatrix type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0.1 0" />
                  <feBlend mode="normal" in2="effect1_dropShadow_1574_57903" result="effect2_dropShadow_1574_57903" />
                  <feBlend mode="normal" in="SourceGraphic" in2="effect2_dropShadow_1574_57903" result="shape" />
                </filter>
              </defs>
            </svg>

          </div>
          <h2 className="text-[20px] font-semibold text-[#1e1e1e]">{header.title}</h2>
          <p className="text-[14px] text-[#686868]">{header.subtitle}</p>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto border-y border-[#EFEFF3] bg-[#fcfcfc] p-6">
          {step === 1 ? (
            <StepBasicDetails
              name={form.name}
              onNameChange={(value) => patchForm({ name: value })}
              inputFinancingCategoryId={form.inputFinancingCategoryId}
              onInputFinancingCategoryIdChange={(id) => {
                patchForm({
                  inputFinancingCategoryId: id,
                  ...resolveInputTargetPatchForCategory(categoryOptions, id),
                });
              }}
              categoryOptions={categoryOptions}
              categoriesLoading={categoriesLoading}
              isCropCategory={isCropCategory}
              usesCategoryDerivedInputTarget={usesCategoryDerivedInputTarget}
              subScriptionType={form.subScriptionType}
              onSubScriptionTypeChange={(value) => patchForm({ subScriptionType: value })}
              inputTarget={form.inputTarget}
              customInputTarget={form.customInputTarget}
              onInputTargetChange={(value) => patchForm({ inputTarget: value })}
              onCustomInputTargetChange={(value) => patchForm({ customInputTarget: value })}
              inputSeason={form.inputSeason}
              onInputSeasonChange={(value) => patchForm({ inputSeason: value })}
            />
          ) : null}

          {step === 2 ? (
            <StepInputStructure
              structure={form.structure}
              onStructureChange={(mode) => patchForm({ structure: mode })}
              inputItems={form.inputItems}
              onInputItemsChange={(items) => patchForm({ inputItems: items })}
              monetaryAmount={form.monetaryAmount}
              onMonetaryAmountChange={(value) => patchForm({ monetaryAmount: value })}
              products={products}
              productsLoading={productsLoading}
              selectedProductId={selectedProductId}
              onSelectedProductIdChange={setSelectedProductId}
            />
          ) : null}

          {step === 3 ? (
            <StepFinancialTerms
              form={form}
              onPatch={patchForm}
              walletProviders={walletProviders}
              walletsLoading={walletsLoading}
            />
          ) : null}

          {step === 4 ? (
            <StepReview form={form} onEdit={() => setStep(1)} />
          ) : null}
        </div>

        <div className="flex gap-3 px-6 pt-6">
          {showBack ? (
            <button
              type="button"
              onClick={handleBack}
              disabled={isSubmitting}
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
              if (step === 4) {
                void handleSubmit();
              } else {
                handleContinue();
              }
            }}
            disabled={isSubmitting || isLoading}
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

export default CreatePackageDrawer;
