import { Loader2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';

import {
  getCurrentGeoLocation,
  parseCommitmentAmountInput,
} from '../utils/inputFinancingHelpers';

import RecordRepaymentCashFields from './RecordRepaymentCashFields';
import {
  REPAYMENT_PAYMENT_CHANNEL,
  type RepaymentPaymentType,
} from './recordRepaymentConstants';
import RecordRepaymentProduceFields, {
  type OrganizationProductOption,
} from './RecordRepaymentProduceFields';

import { BanknotePlusIcon } from '@/components/iconSvgs';
import Drawer from '@/components/ui/Drawer';
import { useAppSelector } from '@/hooks';
import { getLocationsByAgent, getProducts } from '@/services/organization';
import { recordRepaymentForInputFinancing } from '@/services/organization/input-financing/inputfinancing.service';
import type { RecordRepaymentPayload } from '@/services/organization/input-financing/inputfinancing.service.types';
import { sharedApis } from '@/services/shared';
import type { WalletListItem } from '@/services/shared/type';
import { selectCurrentLoggedInUserRole } from '@/states/slices/authReducer';
import { getApiErrorMessage } from '@/utils/getApiErrorMessage';

export interface RecordRepaymentModalProps {
  isOpen: boolean;
  businessCode: string | null;
  organizationCode: string | null;
  subscriptionId: number | null;
  subscriberUserId: string | null;
  subscriberName?: string;
  packageName?: string;
  outstandingBalance?: number;
  onClose: () => void;
  onSuccess?: () => void;
}

const OUTLINE_BUTTON_CLASS =
  'flex-1 rounded-[16px] border border-[#E8E8E8] px-2 py-4 text-[14px] leading-none text-[#1e1e1e] hover:bg-[#f8f8f8] disabled:cursor-not-allowed disabled:opacity-50';

const PRIMARY_BUTTON_CLASS =
  'flex flex-1 items-center justify-center gap-2 rounded-[16px] border border-[#059669] bg-[#059669] px-2 py-4 text-[14px] leading-none text-white hover:bg-[#047857] disabled:cursor-not-allowed disabled:opacity-50';

/**
 * Radio indicator for Wallet / Produce payment type cards.
 */
const PaymentTypeRadioIndicator: React.FC<{ selected: boolean }> = ({ selected }) => {
  if (selected) {
    return (
      <span
        className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2 border-[#059669]"
        aria-hidden
      >
        <span className="h-2 w-2 rounded-full bg-[#059669]" />
      </span>
    );
  }

  return <span className="h-4 w-4 shrink-0 rounded-full border-2 border-[#d1d5db]" aria-hidden />;
};

/**
 * Returns today's date as YYYY-MM-DD for the date input default.
 */
function getTodayDateInputValue(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Drawer to record a Wallet or Produce repayment against an input-financing subscription.
 */
const RecordRepaymentModal: React.FC<RecordRepaymentModalProps> = ({
  isOpen,
  businessCode,
  organizationCode,
  subscriptionId,
  subscriberUserId,
  outstandingBalance = 0,
  onClose,
  onSuccess,
}) => {
  const currentLoggedInUserRole: string = useAppSelector(selectCurrentLoggedInUserRole);

  const [paymentType, setPaymentType] = useState<RepaymentPaymentType>('wallet');
  const [amountInput, setAmountInput] = useState<string>('');
  const [paymentDate, setPaymentDate] = useState<string>('');

  const [wallets, setWallets] = useState<WalletListItem[]>([]);
  const [selectedWalletProviderId, setSelectedWalletProviderId] = useState<number | ''>('');
  const [walletsLoading, setWalletsLoading] = useState<boolean>(false);

  const [products, setProducts] = useState<OrganizationProductOption[]>([]);
  const [productsLoading, setProductsLoading] = useState<boolean>(false);
  const [organizationProductId, setOrganizationProductId] = useState<number | ''>('');

  const [locationsLoading, setLocationsLoading] = useState<boolean>(false);
  const [locationId, setLocationId] = useState<number | ''>('');

  const [quantityBrought, setQuantityBrought] = useState<string>('');
  const [grade, setGrade] = useState<string>('');
  const [marketPricePerUnit, setMarketPricePerUnit] = useState<string>('');
  const [warehouseReceiptId, setWarehouseReceiptId] = useState<string>('');
  const [produceImage, setProduceImage] = useState<File | null>(null);
  const [produceImagePreviewUrl, setProduceImagePreviewUrl] = useState<string | null>(null);

  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [geoLoading, setGeoLoading] = useState<boolean>(false);
  const [geoError, setGeoError] = useState<string | null>(null);

  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  /**
   * Updates the produce image file and preview object URL.
   *
   * @param file - Selected image file, or null to clear
   */
  const handleProduceImageChange = useCallback((file: File | null): void => {
    setProduceImagePreviewUrl((previousUrl) => {
      if (previousUrl) {
        URL.revokeObjectURL(previousUrl);
      }
      return file ? URL.createObjectURL(file) : null;
    });
    setProduceImage(file);
  }, []);

  const resetFormState = useCallback((): void => {
    setPaymentType('wallet');
    setAmountInput('');
    setPaymentDate('');
    setWallets([]);
    setSelectedWalletProviderId('');
    setProducts([]);
    setOrganizationProductId('');
    setLocationId('');
    setQuantityBrought('');
    setGrade('');
    setMarketPricePerUnit('');
    setWarehouseReceiptId('');
    setProduceImage(null);
    setProduceImagePreviewUrl((previousUrl) => {
      if (previousUrl) {
        URL.revokeObjectURL(previousUrl);
      }
      return null;
    });
    setLatitude(null);
    setLongitude(null);
    setGeoError(null);
  }, []);

  const loadSubscriberWallets = useCallback(async (): Promise<void> => {
    if (!businessCode || !subscriberUserId) {
      setWallets([]);
      return;
    }

    setWalletsLoading(true);
    try {
      const response = await sharedApis.getUserWallets({
        businessCode,
        userId: subscriberUserId,
        pageNumber: 1,
        pageSize: 50,
      });
      const walletRows = Array.isArray(response.data) ? response.data : [];
      setWallets(walletRows);
      if (walletRows.length === 1) {
        setSelectedWalletProviderId(walletRows[0].walletProviderId);
      }
    } catch (error) {
      console.error('Failed to fetch subscriber wallets', error);
      setWallets([]);
    } finally {
      setWalletsLoading(false);
    }
  }, [businessCode, subscriberUserId]);

  const loadProducts = useCallback(async (): Promise<void> => {
    if (!businessCode) {
      setProducts([]);
      return;
    }

    setProductsLoading(true);
    try {
      const response = await getProducts({ businessCode });
      if (response.succeeded && Array.isArray(response.data)) {
        setProducts(
          response.data.map((product) => ({
            id: product.id,
            productName: product.productName,
          })),
        );
      } else {
        setProducts([]);
      }
    } catch (error) {
      console.error('Failed to load products for produce repayment', error);
      setProducts([]);
    } finally {
      setProductsLoading(false);
    }
  }, [businessCode]);

  const loadLocations = useCallback(async (): Promise<void> => {
    if (!businessCode) {
      setLocationId('');
      return;
    }

    setLocationsLoading(true);
    try {
      const response = await getLocationsByAgent({ businessCode });
      const locationRows = response.data.data;
      const rows = Array.isArray(locationRows) ? locationRows : [];
      if (rows.length > 0) {
        setLocationId(rows[0].id);
      } else {
        setLocationId('');
      }
    } catch (error) {
      console.error('Failed to load locations for produce repayment', error);
      toast.error('Failed to load locations.');
      setLocationId('');
    } finally {
      setLocationsLoading(false);
    }
  }, [businessCode]);

  const loadGeoLocation = useCallback(async (): Promise<void> => {
    setGeoLoading(true);
    setGeoError(null);
    try {
      const coords = await getCurrentGeoLocation();
      setLatitude(coords.latitude);
      setLongitude(coords.longitude);
    } catch (error) {
      console.error('Failed to get geolocation', error);
      setLatitude(null);
      setLongitude(null);
      setGeoError(
        error instanceof Error ? error.message : 'Unable to determine your location.',
      );
    } finally {
      setGeoLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isOpen) {
      resetFormState();
      return;
    }

    if (outstandingBalance > 0) {
      setAmountInput(String(outstandingBalance));
    }
    setPaymentDate(getTodayDateInputValue());
    void loadSubscriberWallets();
    void loadProducts();
    void loadLocations();
    void loadGeoLocation();
  }, [
    isOpen,
    loadGeoLocation,
    loadLocations,
    loadProducts,
    loadSubscriberWallets,
    outstandingBalance,
    resetFormState,
  ]);

  const handleClose = useCallback((): void => {
    if (isSubmitting) {
      return;
    }
    resetFormState();
    onClose();
  }, [isSubmitting, onClose, resetFormState]);

  /**
   * Validates amount shared by Wallet and Produce submit paths.
   *
   * @returns Parsed amount when valid; otherwise null after toasting.
   */
  const validateAmount = useCallback((): number | null => {
    const parsedAmount = parseCommitmentAmountInput(amountInput);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      toast.error('Enter a valid amount.');
      return null;
    }
    if (outstandingBalance > 0 && parsedAmount > outstandingBalance) {
      toast.error('Amount cannot exceed the outstanding balance.');
      return null;
    }
    return parsedAmount;
  }, [amountInput, outstandingBalance]);

  /**
   * Builds and validates the Wallet repayment payload.
   *
   * @returns Payload when valid; otherwise null after toasting.
   */
  const buildWalletPayload = useCallback(
    (amount: number): RecordRepaymentPayload | null => {
      if (selectedWalletProviderId === '') {
        toast.error('Select a payback wallet.');
        return null;
      }
      if (!paymentDate.trim()) {
        toast.error('Select a payment date.');
        return null;
      }
      return {
        amount,
        paymentChannel: REPAYMENT_PAYMENT_CHANNEL.Wallet,
        walletProviderId: selectedWalletProviderId,
        date: paymentDate,
      };
    },
    [paymentDate, selectedWalletProviderId],
  );

  /**
   * Builds and validates the Produce repayment payload.
   * Amount is quantity (KG) × market price per unit.
   *
   * @returns Payload when valid; otherwise null after toasting.
   */
  const buildProducePayload = useCallback((): RecordRepaymentPayload | null => {
    if (organizationProductId === '') {
      toast.error('Select a crop type.');
      return null;
    }
    if (locationId === '') {
      toast.error('No warehouse location available for this agent.');
      return null;
    }
    const quantity = Number(quantityBrought);
    if (!Number.isFinite(quantity) || quantity <= 0) {
      toast.error('Enter a valid quantity.');
      return null;
    }
    const trimmedGrade = grade.trim();
    if (!trimmedGrade) {
      toast.error('Enter a grade.');
      return null;
    }
    const marketPrice = parseCommitmentAmountInput(marketPricePerUnit);
    if (!Number.isFinite(marketPrice) || marketPrice <= 0) {
      toast.error('Enter a valid market price per unit.');
      return null;
    }
    const receiptId = warehouseReceiptId.trim();
    if (!receiptId) {
      toast.error('Enter a warehouse receipt ID.');
      return null;
    }
    if (!produceImage) {
      toast.error('Upload a produce image.');
      return null;
    }
    if (latitude == null || longitude == null) {
      toast.error(geoError ?? 'Location is required to record produce repayment.');
      return null;
    }

    const amount = quantity * marketPrice;
    if (outstandingBalance > 0 && amount > outstandingBalance) {
      toast.error('Amount cannot exceed the outstanding balance.');
      return null;
    }

    return {
      amount,
      paymentChannel: REPAYMENT_PAYMENT_CHANNEL.Produce,
      reference: receiptId,
      produceDetails: {
        organizationProductId,
        locationId,
        quantityBrought: quantity,
        grade: trimmedGrade,
        latitude,
        longitude,
        marketPricePerUnit: marketPrice,
      },
    };
  }, [
    geoError,
    grade,
    latitude,
    locationId,
    longitude,
    marketPricePerUnit,
    organizationProductId,
    outstandingBalance,
    produceImage,
    quantityBrought,
    warehouseReceiptId,
  ]);

  const handleConfirm = async (): Promise<void> => {
    if (
      !businessCode ||
      !organizationCode ||
      subscriptionId == null ||
      subscriptionId <= 0 ||
      !subscriberUserId ||
      isSubmitting
    ) {
      toast.error('Missing subscription details.');
      return;
    }

    let payload: RecordRepaymentPayload | null = null;
    let imageForUpload: File | null = null;

    if (paymentType === 'wallet') {
      const amount = validateAmount();
      if (amount == null) {
        return;
      }
      payload = buildWalletPayload(amount);
    } else {
      payload = buildProducePayload();
      imageForUpload = produceImage;
    }

    if (!payload) {
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await recordRepaymentForInputFinancing(
        { businessCode, organizationCode, currentLoggedInUserRole },
        subscriptionId,
        subscriberUserId,
        payload,
        imageForUpload,
      );
      if (!response.succeeded) {
        toast.error(response.message || 'Failed to record repayment.');
        return;
      }
      toast.success(response.message || 'Repayment recorded.');
      resetFormState();
      onClose();
      onSuccess?.();
    } catch (error) {
      console.error('Failed to record repayment', error);
      toast.error(getApiErrorMessage(error, 'Failed to record repayment.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const isLoadingSupportingData =
    paymentType === 'wallet'
      ? walletsLoading
      : productsLoading || locationsLoading || geoLoading;

  return (
    <Drawer isOpen={isOpen} onClose={handleClose} floatingCloseBtn>
      <div className="flex h-full flex-col pb-8">
        <div className="mb-4 flex flex-col items-center gap-2 px-6 pt-2 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-[12px] border border-[#d1fae5] bg-white">
            <BanknotePlusIcon color="#059669" width={24} height={24} />
          </div>
          <h2 className="text-[20px] font-semibold text-[#1e1e1e]">Record Repayment</h2>
          <p className="text-[13px] leading-relaxed text-[#686868]">
            Capture subscriber repayment details. The system will automatically update outstanding
            balance and recovery percentage
          </p>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto border-y border-[#EFEFF3] bg-[#fcfcfc] p-6">
          <div>
            <p className="mb-3 text-[13px] font-medium text-[#686868]">Payment Type</p>
            <div className="grid grid-cols-2 gap-3">
              {([
                { value: 'wallet', label: 'Wallet' },
                { value: 'produce', label: 'Produce' },
              ] as const).map((option) => {
                const isSelected = paymentType === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setPaymentType(option.value)}
                    disabled={isSubmitting}
                    className={`flex items-center gap-2 rounded-[12px] border border-[#e4e4e6] bg-white px-4 py-3 text-left transition-colors hover:bg-[#fafafa] disabled:cursor-not-allowed disabled:opacity-50 ${
                      isSelected ? 'text-[#059669]' : 'text-[#686868]'
                    }`}
                  >
                    <PaymentTypeRadioIndicator selected={isSelected} />
                    <span className="text-[14px] font-medium">{option.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {paymentType === 'wallet' ? (
            <RecordRepaymentCashFields
              amountInput={amountInput}
              onAmountChange={setAmountInput}
              wallets={wallets}
              walletsLoading={walletsLoading}
              selectedWalletProviderId={selectedWalletProviderId}
              onWalletChange={setSelectedWalletProviderId}
              paymentDate={paymentDate}
              onPaymentDateChange={setPaymentDate}
            />
          ) : (
            <RecordRepaymentProduceFields
              products={products}
              productsLoading={productsLoading}
              organizationProductId={organizationProductId}
              onProductChange={setOrganizationProductId}
              quantityBrought={quantityBrought}
              onQuantityChange={setQuantityBrought}
              grade={grade}
              onGradeChange={setGrade}
              marketPricePerUnit={marketPricePerUnit}
              onMarketPriceChange={setMarketPricePerUnit}
              warehouseReceiptId={warehouseReceiptId}
              onWarehouseReceiptIdChange={setWarehouseReceiptId}
              produceImage={produceImage}
              produceImagePreviewUrl={produceImagePreviewUrl}
              onProduceImageChange={handleProduceImageChange}
            />
          )}
        </div>

        <div className="flex gap-3 px-6 pt-6">
          <button
            type="button"
            onClick={handleClose}
            disabled={isSubmitting}
            className={OUTLINE_BUTTON_CLASS}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void handleConfirm()}
            disabled={isSubmitting || isLoadingSupportingData}
            className={PRIMARY_BUTTON_CLASS}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Processing…
              </>
            ) : (
              'Confirm & Update Ledger'
            )}
          </button>
        </div>
      </div>
    </Drawer>
  );
};

export default RecordRepaymentModal;
