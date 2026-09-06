import { Dialog, Transition } from '@headlessui/react';
import { X } from 'lucide-react';
import { Fragment, useState } from 'react';
import toast from 'react-hot-toast';

import { WarningTriangleIcon } from '@/components/iconSvgs';


export type UserTypeCategory = 'Agent' | 'Farmer' | 'Membership' | 'Organization';

interface DeactivateUserModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess?: () => void;
    userId: string;
    userType: UserTypeCategory;
    userName?: string;
    businessCode?: string;
}

const DeactivateUserModal = ({
    isOpen,
    onClose,
    onSuccess,
    userId,
    userType,
    userName,
    businessCode,
}: DeactivateUserModalProps) => {
    const [reason, setReason] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Capitalize for display (e.g. "Agent", "Farmer")
    const formattedUserType =
        userType.charAt(0).toUpperCase() + userType.slice(1).toLowerCase();

    const handleClose = () => {
        if (isSubmitting) return;
        setReason('');
        onClose();
    };

    const handleDeactivate = async () => {
        if (!reason.trim()) {
        toast.error('Please enter a reason for deactivation');
        return;
        }

        setIsSubmitting(true);
        try {
            // TODO: Replace with official API endpoint when available
            // e.g. await deactivateUser({ userId, userType, businessCode, reason });
            console.log('Deactivating User:', {
                userId,
                userType: formattedUserType,
                userName,
                businessCode,
                reason,
            });

            toast.error(`${formattedUserType} deactivation failed`);
            onSuccess?.();
            handleClose();
        } catch (error: unknown) {
            console.error(`Failed to deactivate ${formattedUserType}:`, error);
            toast.error(`Unable to deactivate ${formattedUserType.toLowerCase()}`);
        } finally {
            setIsSubmitting(false);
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
                            <Dialog.Panel className="w-full max-w-md transform overflow-hidden rounded-[16px] bg-white shadow-xl transition-all">
                                {/* Header */}
                                <div className="relative px-6 pt-16 pb-4">
                                    <button
                                        type="button"
                                        onClick={handleClose}
                                        disabled={isSubmitting}
                                        className="absolute right-4 top-4 text-[#686868] transition-colors hover:text-[#1e1e1e] disabled:opacity-50"
                                    >
                                        <X className="h-5 w-5" />
                                    </button>

                                    <div className="mb-4 flex items-center justify-center">
                                        <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#FF8D28]">
                                            <div className="flex h-10 w-10 items-center justify-center rounded-xl">
                                                <WarningTriangleIcon className="h-6 w-6 text-[#FF8D28]" />
                                            </div>
                                        </div>
                                    </div>

                                    <Dialog.Title className="text-center text-[20px] font-semibold text-[#1e1e1e]">
                                        Deactivate {formattedUserType}
                                    </Dialog.Title>
                                </div>

                                {/* Content */}
                                <div className="border-t border-[#e4e4e6] bg-[#FCFCFC] px-6 py-4">
                                    <label
                                        htmlFor="deactivation-reason"
                                        className="mb-2 block text-[13px] font-medium text-[#686868]"
                                    >
                                        Reason
                                    </label>
                                    <textarea
                                        id="deactivation-reason"
                                        rows={4}
                                        value={reason}
                                        onChange={(e) => setReason(e.target.value)}
                                        placeholder="Enter reason"
                                        disabled={isSubmitting}
                                        className="w-full resize-none rounded-[12px] border border-[#e4e4e6] bg-white p-3 text-[13px] text-[#1e1e1e] placeholder-[#a3a3a3] outline-none transition-colors focus:border-[#d97706] disabled:bg-[#f5f5f5]"
                                    />
                                </div>

                                {/* Footer */}
                                <div className="flex items-center justify-between gap-4 border-t border-[#e4e4e6] px-6 py-4">
                                    <button
                                        type="button"
                                        onClick={handleClose}
                                        disabled={isSubmitting}
                                        className="flex-1 rounded-[12px] border border-[#e4e4e6] px-4 py-2.5 text-[14px] font-medium text-[#686868] transition-colors hover:bg-[#f1f1f3] disabled:opacity-50"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => void handleDeactivate()}
                                        disabled={isSubmitting}
                                        className="flex-1 rounded-[12px] border bg-white px-4 py-2.5 text-[14px] font-medium text-[#FF383C] transition-colors hover:bg-[#fef2f2] disabled:cursor-not-allowed disabled:border-[#e4e4e6] disabled:text-[#a3a3a3] disabled:hover:bg-white"
                                    >
                                        {isSubmitting ? 'Deactivating...' : 'Deactivate'}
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

export default DeactivateUserModal;