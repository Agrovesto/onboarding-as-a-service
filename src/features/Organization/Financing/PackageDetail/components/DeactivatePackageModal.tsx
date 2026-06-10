import { Dialog, Transition } from '@headlessui/react';
import { X } from 'lucide-react';
import { Fragment } from 'react';

import { Deactivate_Farmer_Icon } from '@/components/iconSvgs';

export interface DeactivatePackageModalProps {
  isOpen: boolean;
  packageName: string;
  isSubmitting?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

/**
 * Confirmation modal for deactivating an input financing package.
 */
const DeactivatePackageModal: React.FC<DeactivatePackageModalProps> = ({
  isOpen,
  packageName,
  isSubmitting = false,
  onCancel,
  onConfirm,
}) => (
  <Transition appear show={isOpen} as={Fragment}>
    <Dialog as="div" className="relative z-50" onClose={onCancel}>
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
            <Dialog.Panel className="w-full max-w-[539px] overflow-hidden rounded-[16px] bg-white shadow-xl">
              <div className="relative px-6 py-12 text-center">
                <button
                  type="button"
                  onClick={onCancel}
                  disabled={isSubmitting}
                  className="absolute right-6 top-6 text-[#7a7a7a] hover:text-[#1e1e1e] disabled:opacity-50"
                  aria-label="Close"
                >
                  <X className="h-8 w-8" />
                </button>

                <div className="mx-auto mb-4 flex items-center justify-center">
                  <Deactivate_Farmer_Icon />
                </div>

                <Dialog.Title className="text-[16px] font-medium leading-[1.2] text-[#1e1e1e]">
                  Deactivate Financing Package
                </Dialog.Title>

                <p className="mt-3 text-[14px] leading-relaxed text-[#686868]">
                  You are about to deactivate the{' '}
                  <span className="font-medium text-[#1e1e1e]">{packageName}</span> package
                </p>
              </div>

              <div className="border-t border-[#efeff3] px-8 py-6">
                <div className="flex flex-col gap-4 sm:flex-row">
                  <button
                    type="button"
                    onClick={onCancel}
                    disabled={isSubmitting}
                    className="flex-1 rounded-[16px] border border-[#E8E8E8] px-2 py-4 text-[14px] leading-none text-[#1e1e1e] hover:bg-[#f8f8f8] disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={onConfirm}
                    disabled={isSubmitting}
                    className="flex-1 rounded-[16px] border border-[#E8E8E8] px-2 py-4 text-[14px] leading-none text-[#ef4444] hover:bg-[#fff1f2] disabled:opacity-50"
                  >
                    {isSubmitting ? 'Deactivating...' : 'Deactivate'}
                  </button>
                </div>
              </div>
            </Dialog.Panel>
          </Transition.Child>
        </div>
      </div>
    </Dialog>
  </Transition>
);

export default DeactivatePackageModal;
