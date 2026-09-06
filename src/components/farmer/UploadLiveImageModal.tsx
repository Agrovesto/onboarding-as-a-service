import { Dialog, Transition } from '@headlessui/react';
import { Camera, X, RefreshCw } from 'lucide-react';
import { useState, useEffect, useRef, Fragment, useCallback } from 'react';
import toast from 'react-hot-toast';
import Webcam from 'react-webcam';

import { useWebcamCameraSwitch } from '@/hooks';
import { uploadFarmerLiveImage } from '@/services/agent';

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
  const webcamRef = useRef<Webcam | null>(null);

  const {
    videoConstraints,
    webcamKey,
    mirrored,
    showCameraSwitch,
    switchCamera,
    onUserMedia,
  } = useWebcamCameraSwitch({
    defaultFacingMode: 'user',
    isActive: isOpen,
  });

  // Reset capture state when modal closes (camera switch reset is handled by the hook)
  useEffect(() => {
    if (!isOpen) {
      setCapturedImage(null);
      setIsCameraOpen(true);
    }
  }, [isOpen]);

  const handleSwitchCamera = useCallback((): void => {
    if (capturedImage) {
      setCapturedImage(null);
      setIsCameraOpen(true);
    }
    switchCamera();
  }, [capturedImage, switchCamera]);

  const handleUserMediaError = useCallback((error: string | DOMException) => {
    console.error('Webcam user media error:', error);
    toast.error('Could not access the camera. Check permissions and try again.');
    setIsCameraOpen(false);
  }, []);

  const captureImage = (): void => {
    if (webcamRef.current) {
      const screenshot = webcamRef.current.getScreenshot();
      if (screenshot) {
        setCapturedImage(screenshot);
        setIsCameraOpen(false);
      }
    }
  };

  const handleUploadImage = async (): Promise<void> => {
    if (!capturedImage || !farmerId || !businessCode) {
      toast.error('Please capture an image first');
      return;
    }

    setIsUploading(true);
    try {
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

      const formData = new FormData();
      formData.append('file', blob, 'farmer-image.png');
      formData.append('userType', 'Farmer');

      await uploadFarmerLiveImage(
        {
          businessCode,
          farmerId,
          userType: 'Farmer',
        },
        formData,
      );

      toast.success('Image uploaded successfully');
      onClose();
      if (onSuccess) {
        onSuccess();
      }
    } catch (error: unknown) {
      console.error('Error uploading image:', error);
      const errorMessage = (error as { response?: { data?: { message?: string } } }).response?.data
        ?.message;
      toast.error(errorMessage ?? 'Failed to upload image');
    } finally {
      setIsUploading(false);
    }
  };

  const handleCancel = (): void => {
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
                <div className="flex items-center justify-between px-6 py-4 border-b border-[#e4e4e6]">
                  <div className="flex items-center gap-2">
                    <Camera className="w-5 h-5 text-[#686868]" />
                    <Dialog.Title as="h3" className="text-[#1e1e1e] text-[16px] font-semibold">
                      Upload Photo
                    </Dialog.Title>
                  </div>
                  <button
                    type="button"
                    onClick={onClose}
                    className="text-[#686868] hover:text-[#1e1e1e] transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="p-6">
                  {!capturedImage ? (
                    <>
                      <div className="relative w-full h-[400px] bg-[#f1f1f3] border-2 border-dashed border-[#d1d5db] rounded-[12px] flex items-center justify-center overflow-hidden mb-4">
                        {isCameraOpen ? (
                          <>
                            <Webcam
                              key={webcamKey}
                              audio={false}
                              ref={webcamRef}
                              mirrored={mirrored}
                              screenshotFormat="image/png"
                              className="w-full h-full object-cover"
                              videoConstraints={videoConstraints}
                              onUserMedia={onUserMedia}
                              onUserMediaError={handleUserMediaError}
                            />
                            {showCameraSwitch && (
                              <button
                                type="button"
                                onClick={handleSwitchCamera}
                                className="absolute top-4 right-4 z-10 min-h-[44px] min-w-[44px] flex items-center justify-center bg-white/90 hover:bg-white rounded-full transition-all duration-200 shadow-lg active:scale-95"
                                title="Switch camera"
                                aria-label="Switch between front and back camera"
                              >
                                <RefreshCw className="w-5 h-5 text-gray-700" strokeWidth={2} />
                              </button>
                            )}
                            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                              <svg
                                width="120"
                                height="150"
                                viewBox="0 0 120 150"
                                fill="none"
                                xmlns="http://www.w3.org/2000/svg"
                                className="opacity-50"
                              >
                                <circle
                                  cx="60"
                                  cy="50"
                                  r="35"
                                  stroke="black"
                                  strokeWidth="2"
                                  fill="none"
                                />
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
                    <div className="relative w-full h-[400px] bg-[#f1f1f3] border-2 border-dashed border-[#d1d5db] rounded-[12px] flex items-center justify-center overflow-hidden mb-4">
                      <img
                        src={capturedImage}
                        alt="Captured"
                        className="w-full h-full object-contain"
                      />
                    </div>
                  )}

                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={handleCancel}
                      disabled={isUploading}
                      className="flex-1 px-4 py-[10px] bg-white border border-[#e4e4e6] rounded-[16px] text-[#686868] text-[14px] font-medium hover:bg-[#f1f1f3] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Cancel
                    </button>
                    {!capturedImage ? (
                      <button
                        type="button"
                        onClick={captureImage}
                        disabled={!isCameraOpen || isUploading}
                        className="flex-1 px-4 py-2 bg-[#059669] rounded-[16px] text-white text-[14px] font-medium hover:bg-[#047857] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                      >
                        <Camera className="w-4 h-4" />
                        Take snapshot
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => void handleUploadImage()}
                        disabled={isUploading}
                        className="flex-1 px-4 py-2 bg-[#059669] rounded-[16px] text-white text-[14px] font-medium hover:bg-[#047857] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                      >
                        {isUploading ? (
                          <>
                            <svg
                              className="animate-spin h-4 w-4 text-white"
                              xmlns="http://www.w3.org/2000/svg"
                              fill="none"
                              viewBox="0 0 24 24"
                            >
                              <circle
                                className="opacity-25"
                                cx="12"
                                cy="12"
                                r="10"
                                stroke="currentColor"
                                strokeWidth="4"
                              ></circle>
                              <path
                                className="opacity-75"
                                fill="currentColor"
                                d="M4 12a8 8 0 018-8v8H4z"
                              ></path>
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
