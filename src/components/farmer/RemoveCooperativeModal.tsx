import { Fragment } from 'react';
import { Dialog, Transition } from '@headlessui/react';
import { X, AlertTriangle } from 'lucide-react';

interface RemoveCooperativeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  cooperativeName?: string;
  isRemoving?: boolean;
}

const RemoveCooperativeModal = ({
  isOpen,
  onClose,
  onConfirm,
  cooperativeName,
  isRemoving = false,
}: RemoveCooperativeModalProps) => {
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
              <Dialog.Panel className="w-full max-w-md transform overflow-hidden rounded-[16px] bg-white text-left align-middle shadow-xl transition-all">
                {/* Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-[#e4e4e6]">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5 text-[#dc2626]" />
                    <Dialog.Title
                      as="h3"
                      className="text-[#1e1e1e] text-[16px] font-semibold"
                    >
                      Remove from Cooperative
                    </Dialog.Title>
                  </div>
                  <button
                    onClick={onClose}
                    disabled={isRemoving}
                    className="text-[#686868] hover:text-[#1e1e1e] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Content */}
                <div className="p-6">
                  <p className="text-[#686868] text-[14px] mb-6">
                    Are you sure you want to remove this farmer from{' '}
                    <span className="font-semibold text-[#1e1e1e]">
                      {cooperativeName || 'the cooperative'}
                    </span>
                    ? This action cannot be undone.
                  </p>

                  {/* Action Buttons */}
                  <div className="flex gap-3">
                    <button
                      onClick={onClose}
                      disabled={isRemoving}
                      className="flex-1 px-4 py-[10px] bg-white border border-[#e4e4e6] rounded-[16px] text-[#686868] text-[14px] font-medium hover:bg-[#f1f1f3] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={onConfirm}
                      disabled={isRemoving}
                      className="flex-1 px-4 py-2 bg-[#dc2626] rounded-[16px] text-white text-[14px] font-medium hover:bg-[#b91c1c] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                    >
                      {isRemoving ? (
                        <>
                          <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path>
                          </svg>
                          Removing...
                        </>
                      ) : (
                        'Remove'
                      )}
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
};

export default RemoveCooperativeModal;
