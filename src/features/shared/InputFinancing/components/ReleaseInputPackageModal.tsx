import { Dialog, Transition } from '@headlessui/react';
import { Camera, ChevronDown, Loader2, RefreshCw, X } from 'lucide-react';
import { Fragment, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import toast from 'react-hot-toast';
import Webcam from 'react-webcam';

import {
  formatInputFinancingCurrency,
  formatReleaseTimestamp,
  getCurrentGeoLocation,
} from '../utils/inputFinancingHelpers';

import { useAppSelector, useWebcamCameraSwitch } from '@/hooks';
import { getLocationsByAgent } from '@/services/organization';
import { disburseInputForInputFinancing } from '@/services/organization/input-financing/inputfinancing.service';
import type { GetSubscriptionDetailForInputFinancingResponse } from '@/services/organization/input-financing/inputfinancing.service.types';
import type { LocationListItem } from '@/services/organization/type';
import { sharedApis } from '@/services/shared';
import { selectCurrentLoggedInUserRole } from '@/states/slices/authReducer';
import { getApiErrorMessage } from '@/utils/getApiErrorMessage';
import {
  createNinRemoteValidator,
  getNinValidationMessage,
  NIN_BVN_DIGIT_LENGTH,
  normalizeNinBvnInput,
  sanitizeNinBvnDigits,
} from '@/utils/ninBvn';
import {
  getPhoneNumberValidationMessage,
  PHONE_NUMBER_DIGIT_LENGTH,
  sanitizePhoneNumber,
} from '@/utils/phoneNumber';

type SubscriptionDetail = GetSubscriptionDetailForInputFinancingResponse['data'];

export interface ReleaseInputPackageModalProps {
  isOpen: boolean;
  businessCode: string | null;
  organizationCode: string | null;
  subscriptionId: number | null;
  subscriberUserId: string | null;
  subscriberName?: string;
  packageName?: string;
  subscriber?: SubscriptionDetail['subscriber'];
  packageData?: SubscriptionDetail['package'];
  financingSnapshot?: SubscriptionDetail['financingSnapshot'];
  onClose: () => void;
  onSuccess?: () => void;
}

interface SummaryRowProps {
  label: string;
  value: string;
}

const FIELD_INPUT_CLASS =
  'w-full rounded-[10px] border border-[#e4e4e6] bg-white px-3 py-2 text-[14px] text-[#1e1e1e] outline-none placeholder:text-[#b9b9b9] focus:border-[#059669] disabled:bg-[#fafafa] disabled:text-[#9ca3af]';

const FIELD_SELECT_CLASS =
  'w-full appearance-none rounded-[10px] border border-[#e4e4e6] bg-white px-3 py-2 text-[14px] text-[#1e1e1e] outline-none focus:border-[#059669] disabled:bg-[#fafafa] disabled:text-[#9ca3af]';

const SECTION_TITLE_CLASS = 'mb-2 text-[13px] font-medium text-[#686868]';

/**
 * Converts a webcam data URL snapshot into a File for multipart upload.
 */
const dataUrlToImageFile = (dataUrl: string, filename: string): File => {
  const base64Data = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
  const byteCharacters = atob(base64Data);
  const byteNumbers = new Array(byteCharacters.length);
  for (let index = 0; index < byteCharacters.length; index += 1) {
    byteNumbers[index] = byteCharacters.charCodeAt(index);
  }
  const byteArray = new Uint8Array(byteNumbers);
  return new File([byteArray], filename, { type: 'image/png' });
};

/**
 * Label/value row inside summary cards.
 */
const SummaryRow: React.FC<SummaryRowProps> = ({ label, value }) => (
  <div className="flex items-start justify-between gap-4 py-2">
    <span className="text-[13px] text-[#686868]">{label}</span>
    <span className="text-right text-[13px] font-medium text-[#1e1e1e]">{value}</span>
  </div>
);

/**
 * Modal for releasing an input package to a subscriber after commitment is paid.
 */
const ReleaseInputPackageModal: React.FC<ReleaseInputPackageModalProps> = ({
  isOpen,
  businessCode,
  organizationCode,
  subscriptionId,
  subscriberUserId,
  subscriberName,
  packageName,
  subscriber,
  packageData,
  financingSnapshot,
  onClose,
  onSuccess,
}) => {
  const currentLoggedInUserRole: string = useAppSelector(selectCurrentLoggedInUserRole);
  const webcamRef = useRef<Webcam | null>(null);
  const [warehouseId, setWarehouseId] = useState<number | ''>('');
  const [documentTitle, setDocumentTitle] = useState<string>('');
  const [subscriberPhone, setSubscriberPhone] = useState<string>('');
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [phoneTouched, setPhoneTouched] = useState<boolean>(false);
  const [nin, setNin] = useState<string>('');
  const [ninError, setNinError] = useState<string | null>(null);
  const [verifiedNinValue, setVerifiedNinValue] = useState<string | null>(null);
  const [isNinValidating, setIsNinValidating] = useState<boolean>(false);
  const [userImage, setUserImage] = useState<File | null>(null);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [isCameraOpen, setIsCameraOpen] = useState<boolean>(true);
  const [timestamp, setTimestamp] = useState<string>('');
  const [geoLocation, setGeoLocation] = useState<string>('');
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [geoLoading, setGeoLoading] = useState<boolean>(false);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [warehouses, setWarehouses] = useState<LocationListItem[]>([]);
  const [warehousesLoading, setWarehousesLoading] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const {
    videoConstraints,
    webcamKey,
    mirrored,
    showCameraSwitch,
    switchCamera,
    onUserMedia,
  } = useWebcamCameraSwitch({
    defaultFacingMode: 'environment',
    isActive: isOpen,
  });

  const resolvedPackageName =
    packageName ?? packageData?.packageName ?? subscriber?.package ?? '—';

  const loadWarehouses = useCallback(async (): Promise<void> => {
    if (!businessCode) return;
    setWarehousesLoading(true);
    try {
      const response = await getLocationsByAgent({ businessCode });
      const locations = response.data?.data;
      setWarehouses(Array.isArray(locations) ? locations : []);
    } catch (error) {
      console.error('Failed to fetch warehouse locations', error);
      toast.error('Failed to load warehouse locations.');
      setWarehouses([]);
    } finally {
      setWarehousesLoading(false);
    }
  }, [businessCode]);

  const loadGeoLocation = useCallback(async (): Promise<void> => {
    setGeoLoading(true);
    setGeoError(null);
    try {
      const coords = await getCurrentGeoLocation();
      setLatitude(coords.latitude);
      setLongitude(coords.longitude);
      setGeoLocation(`${coords.latitude}, ${coords.longitude}`);
    } catch (error) {
      console.error('Failed to get geolocation', error);
      setLatitude(null);
      setLongitude(null);
      setGeoLocation('');
      setGeoError(
        error instanceof Error ? error.message : 'Unable to determine your location.',
      );
    } finally {
      setGeoLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isOpen) {
      setWarehouseId('');
      setDocumentTitle('');
      setSubscriberPhone('');
      setPhoneError(null);
      setPhoneTouched(false);
      setNin('');
      setNinError(null);
      setVerifiedNinValue(null);
      setIsNinValidating(false);
      setUserImage(null);
      setCapturedImage(null);
      setIsCameraOpen(true);
      setTimestamp('');
      setGeoLocation('');
      setLatitude(null);
      setLongitude(null);
      setGeoError(null);
      return;
    }

    setTimestamp(formatReleaseTimestamp());
    void loadWarehouses();
    void loadGeoLocation();
  }, [isOpen, loadGeoLocation, loadWarehouses]);

  /**
   * Updates phone digits and clears/revalidates inline error after blur.
   *
   * @param value - Raw phone input from the field.
   */
  const handlePhoneChange = (value: string): void => {
    const nextValue = sanitizePhoneNumber(value);
    setSubscriberPhone(nextValue);
    if (phoneTouched) {
      setPhoneError(getPhoneNumberValidationMessage(nextValue, 'required'));
    }
  };

  /**
   * Marks phone as touched and shows validation feedback.
   */
  const handlePhoneBlur = (): void => {
    setPhoneTouched(true);
    setPhoneError(getPhoneNumberValidationMessage(subscriberPhone, 'required'));
  };

  /**
   * Updates NIN digits and clears any prior remote verification for the old value.
   *
   * @param value - Raw NIN input from the field.
   */
  const handleNinChange = (value: string): void => {
    const nextValue = sanitizeNinBvnDigits(value);
    setNin(nextValue);
    setVerifiedNinValue(null);
    setNinError(getNinValidationMessage(nextValue, true));
  };

  /**
   * Validates NIN locally (required, 11 digits) then remotely via verify API.
   *
   * @returns True when NIN is valid and verified.
   */
  const validateNinRemotely = useCallback(async (): Promise<boolean> => {
    if (!businessCode) {
      setNinError('Missing business context for NIN validation.');
      return false;
    }

    const normalizedNin = normalizeNinBvnInput(nin);
    const localError = getNinValidationMessage(normalizedNin, true);
    if (localError != null) {
      setNinError(localError);
      setVerifiedNinValue(null);
      return false;
    }

    if (verifiedNinValue === normalizedNin) {
      setNinError(null);
      return true;
    }

    setIsNinValidating(true);
    try {
      const validateNin = createNinRemoteValidator((params) =>
        sharedApis.verifyNin({ ...params, businessCode }),
      );
      const result = await validateNin(normalizedNin);
      if (!result.isValid) {
        const message = result.message || 'NIN is invalid';
        setNinError(message);
        setVerifiedNinValue(null);
        toast.error(message);
        return false;
      }
      setVerifiedNinValue(normalizedNin);
      setNinError(null);
      return true;
    } catch (error) {
      console.error('Failed to validate NIN', error);
      const message = 'Unable to validate NIN at this time. Please try again.';
      setNinError(message);
      setVerifiedNinValue(null);
      toast.error(message);
      return false;
    } finally {
      setIsNinValidating(false);
    }
  }, [businessCode, nin, verifiedNinValue]);

  const handleUserMediaError = useCallback((error: string | DOMException): void => {
    console.error('Webcam user media error:', error);
    toast.error('Could not access the camera. Check permissions and try again.');
    setIsCameraOpen(false);
  }, []);

  const captureLiveImage = useCallback((): void => {
    const screenshot = webcamRef.current?.getScreenshot();
    if (screenshot == null) {
      toast.error('Unable to capture image. Please try again.');
      return;
    }

    setCapturedImage(screenshot);
    setUserImage(dataUrlToImageFile(screenshot, 'subscriber-face.png'));
    setIsCameraOpen(false);
  }, []);

  const handleRetakeImage = useCallback((): void => {
    setCapturedImage(null);
    setUserImage(null);
    setIsCameraOpen(true);
  }, []);

  const renderLiveFaceCapture = (): ReactNode => {
    if (capturedImage != null) {
      return (
        <>
          <img
            src={capturedImage}
            alt="Captured face preview"
            className="h-[260px] w-full object-cover"
          />
          <button
            type="button"
            onClick={handleRetakeImage}
            className="absolute right-3 top-3 rounded-[8px] bg-white/90 px-3 py-1 text-[12px] font-medium text-[#059669] shadow-sm hover:bg-white"
          >
            Retake
          </button>
        </>
      );
    }

    if (isCameraOpen) {
      return (
        <>
          <Webcam
            key={webcamKey}
            ref={webcamRef}
            audio={false}
            mirrored={mirrored}
            screenshotFormat="image/png"
            className="h-[260px] w-full object-cover"
            videoConstraints={videoConstraints}
            onUserMedia={onUserMedia}
            onUserMediaError={handleUserMediaError}
          />
          <button
            type="button"
            onClick={captureLiveImage}
            className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/10 hover:bg-black/20"
          >
            <Camera className="h-6 w-6 text-[#059669]" />
            <span className="text-[13px] font-medium text-[#059669]">Tap to capture</span>
          </button>
          {showCameraSwitch ? (
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                switchCamera();
              }}
              className="absolute right-3 top-3 z-20 flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-white/90 shadow-lg transition-all duration-200 hover:bg-white active:scale-95"
              title="Switch camera"
              aria-label="Switch between front and back camera"
            >
              <RefreshCw className="h-5 w-5 text-gray-700" strokeWidth={2} />
            </button>
          ) : null}
        </>
      );
    }

    return (
      <div className="flex h-[160px] items-center justify-center px-4 text-center text-[13px] text-[#686868]">
        Camera not available
      </div>
    );
  };

  const handleSubmit = async (): Promise<void> => {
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

    if (warehouseId === '') {
      toast.error('Select a warehouse location.');
      return;
    }

    if (documentTitle.trim() === '') {
      toast.error('Enter the request document title.');
      return;
    }

    setPhoneTouched(true);
    const phoneValidationError = getPhoneNumberValidationMessage(subscriberPhone, 'required');
    if (phoneValidationError != null) {
      setPhoneError(phoneValidationError);
      toast.error(phoneValidationError);
      return;
    }
    setPhoneError(null);

    const localNinError = getNinValidationMessage(nin, true);
    if (localNinError != null) {
      setNinError(localNinError);
      toast.error(localNinError);
      return;
    }
    setNinError(null);

    if (userImage == null) {
      toast.error('Capture a live face photo to continue.');
      return;
    }

    if (latitude == null || longitude == null) {
      toast.error(geoError ?? 'Location is required to release inputs.');
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await disburseInputForInputFinancing(
        { businessCode, organizationCode, currentLoggedInUserRole },
        subscriptionId,
        subscriberUserId,
        {
          warehouseId,
          nin: normalizeNinBvnInput(nin),
          userImage,
          latitude,
          longitude,
        },
      );

      if (!response.succeeded) {
        toast.error(response.message || 'Failed to release input package.');
        return;
      }

      toast.success(response.message || 'Input package released successfully.');
      onClose();
      onSuccess?.();
    } catch (error) {
      console.error('Failed to release input package', error);
      toast.error(getApiErrorMessage(error, 'Failed to release input package.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Transition appear show={isOpen} as={Fragment}>
      <Dialog as="div" className="relative z-50" onClose={onClose}>
        <Transition.Child
          as={Fragment}
          enter="ease-out duration-300"
          enterFrom="opacity-0"
          enterTo="opacity-100"
          leave="ease-in duration-200"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
        >
          <div className="fixed inset-0 bg-black/40" />
        </Transition.Child>

        <div className="fixed inset-0 overflow-y-auto">
          <div className="flex min-h-full items-center justify-center p-4">
            <Transition.Child
              as={Fragment}
              enter="ease-out duration-300"
              enterFrom="opacity-0 scale-95"
              enterTo="opacity-100 scale-100"
              leave="ease-in duration-200"
              leaveFrom="opacity-100 scale-100"
              leaveTo="opacity-0 scale-95"
            >
              <Dialog.Panel className="flex max-h-[90vh] w-full max-w-[520px] flex-col overflow-hidden rounded-[16px] bg-white shadow-xl">
                <div className="relative shrink-0 px-6 pb-2 pt-8 text-center">
                  <button
                    type="button"
                    onClick={onClose}
                    disabled={isSubmitting}
                    className="absolute right-6 top-6 text-[#7a7a7a] hover:text-[#1e1e1e] disabled:opacity-50"
                    aria-label="Close"
                  >
                    <X className="h-6 w-6" />
                  </button>

                  <div className="mx-auto mb-4 flex items-center justify-center">
                    <svg width="71" height="71" viewBox="0 0 71 71" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <g filter="url(#filter0_dd_1676_82641)">
                        <rect x="7.53125" y="7.53125" width="55" height="55" rx="16" fill="white" />
                        <rect x="8.03125" y="8.03125" width="54" height="54" rx="15.5" stroke="#008F62" />
                        <path d="M34.0312 45.2563V36.1062L26.0312 31.4813V39.5063C26.0312 39.8729 26.1187 40.2063 26.2938 40.5063C26.4688 40.8063 26.7146 41.0479 27.0312 41.2312L34.0312 45.2563ZM36.0312 45.2563L43.0312 41.2312C43.3479 41.0479 43.5938 40.8063 43.7688 40.5063C43.9438 40.2063 44.0312 39.8729 44.0312 39.5063V31.4813L36.0312 36.1062V45.2563ZM40.0063 31.5062L42.9563 29.7812L36.0312 25.8063C35.7146 25.6229 35.3813 25.5312 35.0312 25.5312C34.6813 25.5312 34.3479 25.6229 34.0312 25.8063L32.0563 26.9312L40.0063 31.5062ZM35.0312 34.3813L38.0063 32.6813L30.0813 28.0812L27.0813 29.8063L35.0312 34.3813Z" fill="#059669" />
                      </g>
                      <defs>
                        <filter id="filter0_dd_1676_82641" x="-0.00108528" y="-0.00108528" width="70.0647" height="70.0647" filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
                          <feFlood floodOpacity="0" result="BackgroundImageFix" />
                          <feColorMatrix in="SourceAlpha" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0" result="hardAlpha" />
                          <feMorphology radius="7.53234" operator="dilate" in="SourceAlpha" result="effect1_dropShadow_1676_82641" />
                          <feOffset />
                          <feComposite in2="hardAlpha" operator="out" />
                          <feColorMatrix type="matrix" values="0 0 0 0 0.133333 0 0 0 0 1 0 0 0 0 0.725556 0 0 0 0.05 0" />
                          <feBlend mode="normal" in2="BackgroundImageFix" result="effect1_dropShadow_1676_82641" />
                          <feColorMatrix in="SourceAlpha" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0" result="hardAlpha" />
                          <feOffset />
                          <feGaussianBlur stdDeviation="2" />
                          <feComposite in2="hardAlpha" operator="out" />
                          <feColorMatrix type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0.1 0" />
                          <feBlend mode="normal" in2="effect1_dropShadow_1676_82641" result="effect2_dropShadow_1676_82641" />
                          <feBlend mode="normal" in="SourceGraphic" in2="effect2_dropShadow_1676_82641" result="shape" />
                        </filter>
                      </defs>
                    </svg>
                  </div>

                  <Dialog.Title className="text-[20px] font-semibold text-[#1e1e1e]">
                    Release Input Package
                  </Dialog.Title>
                </div>

                <div className="flex-1 space-y-5 overflow-y-auto px-6 pb-6">
                  <div>
                    <p className={SECTION_TITLE_CLASS}>Subscriber &amp; Package Info</p>
                    <div className="rounded-[12px] border border-[#efeff3] px-4 py-1">
                      <SummaryRow label="Subscriber" value={subscriberName ?? subscriber?.name ?? '—'} />
                      <SummaryRow label="Package" value={resolvedPackageName} />
                      <SummaryRow
                        label="Total Commitment Paid"
                        value={formatInputFinancingCurrency(financingSnapshot?.commitmentPaid ?? 0)}
                      />
                      <SummaryRow
                        label="Package Value"
                        value={formatInputFinancingCurrency(packageData?.totalValue ?? 0)}
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      className="mb-1 block text-[13px] text-[#686868]"
                      htmlFor="release-document-title"
                    >
                      Request Document
                    </label>
                    <input
                      id="release-document-title"
                      type="text"
                      value={documentTitle}
                      onChange={(event) => setDocumentTitle(event.target.value)}
                      placeholder="Enter document title"
                      className={FIELD_INPUT_CLASS}
                    />
                  </div>

                  <div>
                    <p className={SECTION_TITLE_CLASS}>Identity &amp; Delivery Verification</p>
                    <label
                      className="mb-1 block text-[13px] text-[#686868]"
                      htmlFor="release-subscriber-phone"
                    >
                      Subscriber phone number
                    </label>
                    <input
                      id="release-subscriber-phone"
                      type="text"
                      inputMode="tel"
                      autoComplete="tel"
                      maxLength={PHONE_NUMBER_DIGIT_LENGTH}
                      value={subscriberPhone}
                      onChange={(event) => handlePhoneChange(event.target.value)}
                      onBlur={handlePhoneBlur}
                      placeholder="Enter 11-digit phone number"
                      disabled={isSubmitting}
                      aria-invalid={phoneError != null}
                      className={`${FIELD_INPUT_CLASS} ${phoneError != null ? 'border-[#ff383c] focus:border-[#ff383c]' : ''}`}
                    />
                    {phoneError != null ? (
                      <p className="mt-1 text-[12px] text-[#ff383c]">{phoneError}</p>
                    ) : null}
                  </div>

                  <div>
                    <label
                      className="mb-1 block text-[13px] text-[#686868]"
                      htmlFor="release-warehouse"
                    >
                      Warehouse Location
                    </label>
                    <div className="relative">
                      <select
                        id="release-warehouse"
                        value={warehouseId}
                        onChange={(event) => {
                          const { value } = event.target;
                          if (value === '') {
                            setWarehouseId('');
                            return;
                          }
                          setWarehouseId(Number(value));
                        }}
                        disabled={warehousesLoading || warehouses.length === 0 || isSubmitting}
                        className={FIELD_SELECT_CLASS}
                      >
                        <option value="">
                          {warehousesLoading ? 'Loading warehouses...' : 'Select'}
                        </option>
                        {warehouses.map((warehouse) => (
                          <option key={warehouse.id} value={warehouse.id}>
                            {warehouse.locationName}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#686868]" />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-[13px] text-[#686868]" htmlFor="release-nin">
                      NIN
                    </label>
                    <input
                      id="release-nin"
                      type="text"
                      inputMode="numeric"
                      autoComplete="off"
                      maxLength={NIN_BVN_DIGIT_LENGTH}
                      value={nin}
                      onChange={(event) => handleNinChange(event.target.value)}
                      onBlur={() => {
                        void validateNinRemotely();
                      }}
                      placeholder={`Enter ${NIN_BVN_DIGIT_LENGTH}-digit NIN`}
                      disabled={isSubmitting || isNinValidating}
                      aria-invalid={ninError != null}
                      className={`${FIELD_INPUT_CLASS} ${ninError != null ? 'border-[#ff383c] focus:border-[#ff383c]' : ''}`}
                    />
                    {isNinValidating ? (
                      <p className="mt-1 text-[12px] text-[#686868]">Validating NIN...</p>
                    ) : null}
                    {!isNinValidating && ninError != null ? (
                      <p className="mt-1 text-[12px] text-[#ff383c]">{ninError}</p>
                    ) : null}
                  </div>

                  <div>
                    <p className="mb-2 text-[13px] text-[#686868]">Live Face Capture</p>
                    <div className="relative min-h-[260px] overflow-hidden rounded-[12px] border border-dashed border-[#d1d5db] bg-[#fafafa]">
                      {renderLiveFaceCapture()}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label
                        className="mb-1 block text-[13px] text-[#686868]"
                        htmlFor="release-timestamp"
                      >
                        Timestamp
                      </label>
                      <input
                        id="release-timestamp"
                        type="text"
                        readOnly
                        value={timestamp}
                        placeholder="Enter"
                        className={FIELD_INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label
                        className="mb-1 block text-[13px] text-[#686868]"
                        htmlFor="release-geo"
                      >
                        Geo-location
                      </label>
                      <input
                        id="release-geo"
                        type="text"
                        readOnly
                        value={
                          geoLoading
                            ? 'Detecting location...'
                            : geoLocation !== ''
                              ? geoLocation
                              : (geoError ?? 'Enter')
                        }
                        className={FIELD_INPUT_CLASS}
                      />
                      {geoError != null ? (
                        <button
                          type="button"
                          onClick={() => void loadGeoLocation()}
                          className="mt-1 text-[12px] text-[#059669] hover:underline"
                        >
                          Retry location
                        </button>
                      ) : null}
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 gap-3 border-t border-[#efeff3] px-6 py-4">
                  <button
                    type="button"
                    onClick={onClose}
                    disabled={isSubmitting}
                    className="flex-1 rounded-[16px] border border-[#E8E8E8] px-4 py-3 text-[14px] text-[#1e1e1e] hover:bg-[#f8f8f8] disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleSubmit()}
                    disabled={isSubmitting || warehousesLoading || geoLoading}
                    className="flex flex-1 items-center justify-center gap-2 rounded-[16px] border border-[#059669] bg-[#059669] px-4 py-3 text-[14px] text-white hover:bg-[#047857] disabled:opacity-50"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Processing…
                      </>
                    ) : (
                      'Confirm Delivery'
                    )}
                  </button>
                </div>
              </Dialog.Panel>
            </Transition.Child>
          </div>
        </div>
      </Dialog>
    </Transition>
  );
};

export default ReleaseInputPackageModal;
