import { Dialog, Transition } from '@headlessui/react';
import { X } from 'lucide-react';
import React, { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';

import { Bulk_Upload_Icon, Upload_document_icon } from '@/assets/images';
import { useAppSelector } from '@/hooks';
import { uploadCommitmentFormForInputFinancing } from '@/services/organization/input-financing/inputfinancing.service';
import { selectCurrentLoggedInUserRole } from '@/states/slices/authReducer';
import { getApiErrorMessage } from '@/utils/getApiErrorMessage';

const MAX_FILE_SIZE_BYTES = 2 * 1024 * 1024;

export interface UploadCommissionLetterModalProps {
  /** Whether the modal is visible. */
  isOpen: boolean;
  /** Organization business code for the upload request. */
  businessCode: string;
  /** Active organization code for scoped APIs. */
  organizationCode: string;
  /** Subscription receiving the uploaded letter. */
  subscriptionId: number;
  /** Closes the modal. */
  onClose: () => void;
  /** Called after a successful upload. */
  onSuccess?: () => void;
}

/**
 * Modal for uploading a commission/commitment letter via multipart form-data.
 * Mirrors the BulkUploadModal file-drop UX with Cancel / Upload actions and loading state.
 */
const UploadCommissionLetterModal: React.FC<UploadCommissionLetterModalProps> = ({
  isOpen,
  businessCode,
  organizationCode,
  subscriptionId,
  onClose,
  onSuccess,
}) => {
  const currentLoggedInUserRole: string = useAppSelector(selectCurrentLoggedInUserRole);
  const [file, setFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) {
      setFile(null);
      setIsUploading(false);
    }
  }, [isOpen]);

  /**
   * Validates and stores the selected upload file.
   *
   * @param nextFile - File chosen by the user, or null to clear.
   */
  const applySelectedFile = useCallback((nextFile: File | null): void => {
    if (nextFile == null) {
      setFile(null);
      return;
    }
    if (nextFile.size > MAX_FILE_SIZE_BYTES) {
      toast.error('File must be 2MB or smaller.');
      return;
    }
    setFile(nextFile);
  }, []);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>): void => {
    applySelectedFile(event.target.files?.[0] ?? null);
    event.target.value = '';
  };

  const handleDragOver = (event: React.DragEvent<HTMLDivElement>): void => {
    event.preventDefault();
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>): void => {
    event.preventDefault();
    if (event.dataTransfer.files.length === 0) {
      applySelectedFile(null);
      return;
    }
    applySelectedFile(event.dataTransfer.files[0]);
  };

  const handleClose = (): void => {
    if (isUploading) return;
    setFile(null);
    onClose();
  };

  /**
   * Uploads the selected file to the commitment-form endpoint.
   */
  const handleUpload = async (): Promise<void> => {
    if (file == null || isUploading) return;
    if (!businessCode || !organizationCode) {
      toast.error('Missing organization context. Please refresh and try again.');
      return;
    }
    if (!Number.isFinite(subscriptionId) || subscriptionId <= 0) {
      toast.error('Invalid subscription.');
      return;
    }

    setIsUploading(true);
    try {
      const response = await uploadCommitmentFormForInputFinancing(
        { businessCode, organizationCode, currentLoggedInUserRole },
        subscriptionId,
        file,
      );
      if (!response.succeeded) {
        toast.error(response.message || 'Failed to upload commission letter.');
        return;
      }
      toast.success(response.message || 'Commission letter uploaded.');
      setFile(null);
      onSuccess?.();
      onClose();
    } catch (uploadError) {
      toast.error(getApiErrorMessage(uploadError, 'Failed to upload commission letter.'));
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <Transition appear show={isOpen} as={Fragment}>
      <Dialog as="div" className="relative z-50" onClose={handleClose}>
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
              <Dialog.Panel className="w-full max-w-md transform overflow-hidden rounded-[16px] bg-white shadow-xl transition-all">
                <div className="relative px-6 pb-4 pt-6">
                  <button
                    type="button"
                    onClick={handleClose}
                    disabled={isUploading}
                    className="absolute right-4 top-4 text-[#686868] transition-colors hover:text-[#1e1e1e] disabled:opacity-50"
                  >
                    <X className="h-5 w-5" />
                  </button>

                  <div className="mb-4 flex items-center justify-center">
                    <img src={Bulk_Upload_Icon} alt="" className="h-16 w-16" />
                  </div>

                  <Dialog.Title className="mb-2 text-center text-[20px] font-bold text-[#1e1e1e]">
                    Upload Commission Letter
                  </Dialog.Title>
                  <p className="text-center text-[13px] text-[#1e1e1e]">
                    Upload the signed commission letter for this subscription.
                  </p>
                </div>

                <div className="space-y-4 border-t border-[#e4e4e6] bg-[#fcfcfc] px-6 pb-6 pt-4">
                  <div
                    role="button"
                    tabIndex={0}
                    aria-label="Upload commission letter file"
                    onDragOver={handleDragOver}
                    onDrop={handleDrop}
                    onClick={() => {
                      if (!isUploading) fileInputRef.current?.click();
                    }}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        if (!isUploading) fileInputRef.current?.click();
                      }
                    }}
                    className="cursor-pointer rounded-[12px] border-2 border-dashed border-[#e4e4e6] p-8 text-center transition-colors hover:border-[#059669]"
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".pdf,application/pdf,image/png,image/jpeg"
                      onChange={handleFileChange}
                      className="hidden"
                      disabled={isUploading}
                    />
                    {file ? (
                      <div className="space-y-2">
                        <img
                          src={Upload_document_icon}
                          alt=""
                          className="mx-auto h-8 w-8"
                        />
                        <p className="text-[14px] font-medium text-[#059669]">{file.name}</p>
                        <p className="text-[12px] text-[#686868]">
                          {(file.size / 1024).toFixed(2)} KB
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <img
                          src={Upload_document_icon}
                          alt=""
                          className="mx-auto h-8 w-8"
                        />
                        <p className="text-[14px] font-medium text-[#059669]">Upload Document</p>
                        <p className="text-[12px] text-[#686868]">pdf, png, jpg • up to 2mb</p>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4 border-t border-[#e4e4e6] px-6 py-4">
                  <button
                    type="button"
                    onClick={handleClose}
                    disabled={isUploading}
                    className="flex-1 rounded-[12px] border border-[#e4e4e6] px-4 py-2 text-[14px] font-medium text-[#686868] transition-colors hover:bg-[#f1f1f3] disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleUpload()}
                    disabled={isUploading || file == null}
                    className="flex-1 rounded-[12px] bg-[#059669] px-4 py-2 text-[14px] font-medium text-white transition-colors hover:bg-[#047857] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isUploading ? 'Uploading…' : 'Upload Letter'}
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

export default UploadCommissionLetterModal;
