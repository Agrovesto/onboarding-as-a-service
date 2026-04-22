import { Dialog, Transition } from '@headlessui/react';
import { Camera, X, RefreshCw } from 'lucide-react';
import { useState, useEffect, useRef, Fragment, useCallback, useMemo } from 'react';
import toast from 'react-hot-toast';
import Webcam from 'react-webcam';

import { uploadFarmerLiveImage } from '@/services/agent';

const isLikelyMobileHandset = (): boolean => {
  if (typeof navigator === 'undefined') {
    return false;
  }
  return /Android|iPhone|iPad|iPod|webOS|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
};

const orderVideoDeviceIdsForSelfieFirst = (videoInputs: MediaDeviceInfo[]): string[] => {
  const withIds = videoInputs.filter((d) => Boolean(d.deviceId));
  const seen = new Set<string>();
  const ordered: MediaDeviceInfo[] = [];
  for (const d of withIds) {
    if (seen.has(d.deviceId)) continue;
    seen.add(d.deviceId);
    ordered.push(d);
  }
  const frontScore = (label: string): number => {
    const l = label.toLowerCase();
    if (/front|user|selfie|face|inward|前置|前/i.test(l)) return 2;
    if (/back|rear|environment|outward|world|后置|后/i.test(l)) return 0;
    return 1;
  };
  ordered.sort((a, b) => frontScore(b.label) - frontScore(a.label));
  return ordered.map((d) => d.deviceId);
};

interface UploadLiveImageModalProps {
  isOpen: boolean;
  onClose: () => void;
  businessCode: string | null;
  farmerId: string;
  onSuccess?: () => void;
}

const UploadLiveImageModal = ({
  isOpen,
  onClose,
  businessCode,
  farmerId,
  onSuccess,
}: UploadLiveImageModalProps) => {
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [isCameraOpen, setIsCameraOpen] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [availableCameras, setAvailableCameras] = useState<MediaDeviceInfo[]>([]);
  /** After getUserMedia, mobile browsers expose distinct deviceIds — use these for reliable front/back switch */
  const [videoDeviceIds, setVideoDeviceIds] = useState<string[]>([]);
  const [activeDeviceIndex, setActiveDeviceIndex] = useState<number>(0);
  const [useDeviceIdMode, setUseDeviceIdMode] = useState<boolean>(false);
  const webcamRef = useRef<Webcam | null>(null);

  const refreshVideoDevices = useCallback(async (): Promise<void> => {
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const videoInputs = devices.filter((d) => d.kind === 'videoinput');
      setAvailableCameras(videoInputs);
      const orderedIds = orderVideoDeviceIdsForSelfieFirst(videoInputs);
      setVideoDeviceIds(orderedIds);
      if (orderedIds.length >= 2) {
        setUseDeviceIdMode(true);
        setActiveDeviceIndex((prev) => Math.min(prev, orderedIds.length - 1));
      } else {
        setUseDeviceIdMode(false);
        setActiveDeviceIndex(0);
      }
    } catch (error) {
      console.error('Error detecting cameras:', error);
    }
  }, []);

  // Reset modal state when it closes
  useEffect(() => {
    if (!isOpen) {
      setCapturedImage(null);
      setIsCameraOpen(true);
      setFacingMode('user');
      setVideoDeviceIds([]);
      setActiveDeviceIndex(0);
      setUseDeviceIdMode(false);
    }
  }, [isOpen]);

  // Detect cameras when modal opens (labels/deviceIds may be empty until a stream exists)
  useEffect(() => {
    if (isOpen) {
      void refreshVideoDevices();
    }
  }, [isOpen, refreshVideoDevices]);

  const showCameraSwitch = useMemo((): boolean => {
    if (videoDeviceIds.length > 1) return true;
    if (availableCameras.length > 1) return true;
    return isLikelyMobileHandset();
  }, [videoDeviceIds.length, availableCameras.length]);

  const videoConstraints = useMemo(() => {
    if (useDeviceIdMode && videoDeviceIds.length >= 2 && videoDeviceIds[activeDeviceIndex]) {
      return { deviceId: { exact: videoDeviceIds[activeDeviceIndex] } };
    }
    return { facingMode };
  }, [useDeviceIdMode, videoDeviceIds, activeDeviceIndex, facingMode]);

  const webcamKey = useMemo((): string => {
    if (useDeviceIdMode && videoDeviceIds[activeDeviceIndex]) {
      return `device-${videoDeviceIds[activeDeviceIndex]}`;
    }
    return `facing-${facingMode}`;
  }, [useDeviceIdMode, videoDeviceIds, activeDeviceIndex, facingMode]);

  const mirrorPreview = useMemo((): boolean => {
    if (useDeviceIdMode && videoDeviceIds[activeDeviceIndex]) {
      const label =
        availableCameras.find((d) => d.deviceId === videoDeviceIds[activeDeviceIndex])?.label ?? '';
      const l = label.toLowerCase();
      return /front|user|selfie|face|inward|前置|前/i.test(l);
    }
    return facingMode === 'user';
  }, [useDeviceIdMode, videoDeviceIds, activeDeviceIndex, availableCameras, facingMode]);

  // Switch camera function
  const switchCamera = useCallback(() => {
    if (capturedImage) {
      setCapturedImage(null);
      setIsCameraOpen(true);
    }
    if (useDeviceIdMode && videoDeviceIds.length >= 2) {
      setActiveDeviceIndex((i) => (i + 1) % videoDeviceIds.length);
      return;
    }
    setFacingMode((prev) => (prev === 'user' ? 'environment' : 'user'));
  }, [capturedImage, useDeviceIdMode, videoDeviceIds.length]);

  const handleUserMedia = useCallback(() => {
    void refreshVideoDevices();
  }, [refreshVideoDevices]);

  const handleUserMediaError = useCallback((error: string | DOMException) => {
    console.error('Webcam user media error:', error);
    toast.error('Could not access the camera. Check permissions and try again.');
    setIsCameraOpen(false);
  }, []);

  // Capture image from webcam
  const captureImage = () => {
    if (webcamRef.current) {
      const screenshot = webcamRef.current.getScreenshot();
      if (screenshot) {
        setCapturedImage(screenshot);
        setIsCameraOpen(false);
      }
    }
  };

  // Handle upload image
  const handleUploadImage = async () => {
    if (!capturedImage || !farmerId || !businessCode) {
      toast.error('Please capture an image first');
      return;
    }

    setIsUploading(true);
    try {
      // Convert base64 image to Blob
      const base64Data = capturedImage.includes(',')
        ? capturedImage.split(',')[1]
        : capturedImage;

      const byteCharacters = atob(base64Data);
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      const blob = new Blob([byteArray], { type: 'image/png' });

      // Create FormData with the file and userType
      const formData = new FormData();
      formData.append('file', blob, 'farmer-image.png');
      formData.append('userType', 'Farmer');

      await uploadFarmerLiveImage(
        {
          businessCode,
          farmerId,
          userType: 'Farmer',
        },
        formData
      );

      toast.success('Image uploaded successfully');
      onClose();
      if (onSuccess) {
        onSuccess();
      }
    } catch (error: unknown) {
      console.error('Error uploading image:', error);
      const errorMessage = (error as { response?: { data?: { message?: string } } }).response?.data?.message;
      toast.error(errorMessage ?? 'Failed to upload image');
    } finally {
      setIsUploading(false);
    }
  };

  const handleCancel = () => {
    if (capturedImage) {
      setCapturedImage(null);
      setIsCameraOpen(true);
    } else {
      onClose();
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
          <div className="fixed inset-0 bg-black bg-opacity-40" />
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
              <Dialog.Panel className="w-full max-w-[539px] transform overflow-hidden rounded-[16px] bg-white text-left align-middle shadow-xl transition-all">
                {/* Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-[#e4e4e6]">
                  <div className="flex items-center gap-2">
                    <Camera className="w-5 h-5 text-[#686868]" />
                    <Dialog.Title
                      as="h3"
                      className="text-[#1e1e1e] text-[16px] font-semibold"
                    >
                      Upload Photo
                    </Dialog.Title>
                  </div>
                  <button
                    onClick={onClose}
                    className="text-[#686868] hover:text-[#1e1e1e] transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Content */}
                <div className="p-6">
                  {!capturedImage ? (
                    <>
                      {/* Camera View */}
                      <div className="relative w-full h-[400px] bg-[#f1f1f3] border-2 border-dashed border-[#d1d5db] rounded-[12px] flex items-center justify-center overflow-hidden mb-4">
                        {isCameraOpen ? (
                          <>
                            <Webcam
                              key={webcamKey}
                              audio={false}
                              ref={webcamRef}
                              mirrored={mirrorPreview}
                              screenshotFormat="image/png"
                              className="w-full h-full object-cover"
                              videoConstraints={videoConstraints}
                              onUserMedia={handleUserMedia}
                              onUserMediaError={handleUserMediaError}
                            />
                            {/* Camera switch: after stream starts, deviceIds populate on mobile; fallback uses facingMode */}
                            {showCameraSwitch && (
                              <button
                                type="button"
                                onClick={switchCamera}
                                className="absolute top-4 right-4 z-10 min-h-[44px] min-w-[44px] flex items-center justify-center bg-white/90 hover:bg-white rounded-full transition-all duration-200 shadow-lg active:scale-95"
                                title="Switch camera"
                                aria-label="Switch between front and back camera"
                              >
                                <RefreshCw className="w-5 h-5 text-gray-700" strokeWidth={2} />
                              </button>
                            )}
                            {/* Face Silhouette Guide - Black outline of head and shoulders */}
                            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                              <svg
                                width="120"
                                height="150"
                                viewBox="0 0 120 150"
                                fill="none"
                                xmlns="http://www.w3.org/2000/svg"
                                className="opacity-50"
                              >
                                {/* Head (circle) */}
                                <circle cx="60" cy="50" r="35" stroke="black" strokeWidth="2" fill="none" />
                                {/* Shoulders (trapezoid/rectangle) */}
                                <path
                                  d="M 30 85 L 90 85 L 100 120 L 20 120 Z"
                                  stroke="black"
                                  strokeWidth="2"
                                  fill="none"
                                />
                              </svg>
                            </div>
                          </>
                        ) : (
                          <div className="text-center text-[#686868] text-[13px]">
                            Camera not available
                          </div>
                        )}
                      </div>

                      {/* Instructions */}
                      <div className="text-center mb-6">
                        <p className="text-[#686868] text-[13px] mb-1">
                          Find a well-lit area and center farmer&apos;s face in the frame.
                        </p>
                        <p className="text-[#686868] text-[13px]">
                          Hold still and take a clear photo.
                        </p>
                      </div>
                    </>
                  ) : (
                    <>
                      {/* Preview View */}
                      <div className="relative w-full h-[400px] bg-[#f1f1f3] border-2 border-dashed border-[#d1d5db] rounded-[12px] flex items-center justify-center overflow-hidden mb-4">
                        <img
                          src={capturedImage}
                          alt="Captured"
                          className="w-full h-full object-contain"
                        />
                      </div>
                    </>
                  )}

                  {/* Action Buttons */}
                  <div className="flex gap-3">
                    <button
                      onClick={handleCancel}
                      disabled={isUploading}
                      className="flex-1 px-4 py-[10px] bg-white border border-[#e4e4e6] rounded-[16px] text-[#686868] text-[14px] font-medium hover:bg-[#f1f1f3] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Cancel
                    </button>
                    {!capturedImage ? (
                      <button
                        onClick={captureImage}
                        disabled={!isCameraOpen || isUploading}
                        className="flex-1 px-4 py-2 bg-[#059669] rounded-[16px] text-white text-[14px] font-medium hover:bg-[#047857] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                      >
                        <Camera className="w-4 h-4" />
                        Take snapshot
                      </button>
                    ) : (
                      <button
                        onClick={() => void handleUploadImage()}
                        disabled={isUploading}
                        className="flex-1 px-4 py-2 bg-[#059669] rounded-[16px] text-white text-[14px] font-medium hover:bg-[#047857] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                      >
                        {isUploading ? (
                          <>
                            <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path>
                            </svg>
                            Uploading...
                          </>
                        ) : (
                          'Save'
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </Dialog.Panel>
            </Transition.Child>
          </div>
        </div>
      </Dialog>
    </Transition>
  );
};

export default UploadLiveImageModal;
