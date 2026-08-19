import { Dialog, Transition } from '@headlessui/react';
import { Loader2, X } from 'lucide-react';
import { Fragment } from 'react';

import InputReleaseRequestWarningIcon from './InputReleaseRequestWarningIcon';

export interface ApproveInputReleaseRequestModalProps {
  isOpen: boolean;
  isSubmitting?: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

/**
 * Confirmation modal before approving an input release request.
 */
const ApproveInputReleaseRequestModal: React.FC<ApproveInputReleaseRequestModalProps> = ({
  isOpen,
  isSubmitting = false,
  onClose,
  onConfirm,
}) => (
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
            <Dialog.Panel className="w-full max-w-[480px] overflow-hidden rounded-[18px] bg-white shadow-xl">
              <div className="relative px-6 pb-4 pt-8 text-center">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={isSubmitting}
                  className="absolute right-4 top-4 text-[#7a7a7a] hover:text-[#1e1e1e] disabled:opacity-50"
                  aria-label="Close"
                >
                  <X className="h-6 w-6" />
                </button>

                <InputReleaseRequestWarningIcon />

                <Dialog.Title className="text-[18px] font-semibold text-[#1e1e1e]">
                  Approve Input Release Request
                </Dialog.Title>
                <p className="mt-3 text-[14px] leading-relaxed text-[#686868]">
                  Are you sure you want to approve this input release request? Once approved, the
                  requested input will be released to the farmer and the request will be marked as
                  approved.
                </p>
              </div>

              <div className="flex gap-3 border-t border-[#efeff3] px-6 py-4">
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
                  onClick={onConfirm}
                  disabled={isSubmitting}
                  className="flex flex-1 items-center justify-center gap-2 rounded-[16px] border border-[#059669] bg-[#059669] px-4 py-3 text-[14px] font-medium text-white hover:bg-[#047857] disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Approving…
                    </>
                  ) : (
                    'Approve Request'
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

export default ApproveInputReleaseRequestModal;
