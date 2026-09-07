/* eslint-disable jsx-a11y/no-static-element-interactions */
/* eslint-disable jsx-a11y/click-events-have-key-events */
import { Check, ChevronDown, Loader2, Search, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';

import Drawer from '@/components/ui/Drawer';
import {
    getOrganizationFarmers,
    OrganizationAssignMembershipToFarmer,
} from '@/services/organization';
import type { GetOrganizationFarmersResponse } from '@/services/organization/type';

interface SelectedFarmer {
    farmerId: number;
    farmerUserId: string;
    name: string;
}

interface AssignFarmersToMembershipDrawerProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
    businessCode: string;
    membershipId?: string | number;
}

const AssignFarmersToMembershipDrawer = ({
    isOpen,
    onClose,
    onSuccess,
    businessCode,
    membershipId,
}: AssignFarmersToMembershipDrawerProps) => {
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isLoadingFarmers, setIsLoadingFarmers] = useState(false);
    const [farmersList, setFarmersList] = useState<
        GetOrganizationFarmersResponse['data']
    >([]);
    const [selectedFarmers, setSelectedFarmers] = useState<SelectedFarmer[]>([]);

    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');

    const resetForm = useCallback(() => {
        setSelectedFarmers([]);
        setSearchTerm('');
        setIsDropdownOpen(false);
        setIsSubmitting(false);
    }, []);

    useEffect(() => {
        if (!isOpen) resetForm();
    }, [isOpen, resetForm]);

    useEffect(() => {
        if (!isOpen || !businessCode) return;

        const fetchFarmers = async () => {
            setIsLoadingFarmers(true);
            try {
                const response = await getOrganizationFarmers({
                    businessCode,
                    pageSize: 100,
                });
                if (response.succeeded && Array.isArray(response.data)) {
                    setFarmersList(response.data);
                }
            } catch (error) {
                console.error('Failed to load farmers:', error);
                toast.error('Failed to load farmers list.');
            } finally {
                setIsLoadingFarmers(false);
            }
        };

        void fetchFarmers();
    }, [isOpen, businessCode]);

    const handleToggleFarmer = (
        farmer: GetOrganizationFarmersResponse['data'][number],
    ) => {
        setSelectedFarmers((prev) => {
            const exists = prev.some((f) => f.farmerId === farmer.farmerId);
            if (exists) {
                return prev.filter((f) => f.farmerId !== farmer.farmerId);
            }
            return [
                ...prev,
                {
                    farmerId: farmer.farmerId,
                    farmerUserId: farmer.userId,
                    name: farmer.name,
                },
            ];
        });
    };

    const handleRemoveFarmer = (farmerId: number) => {
        setSelectedFarmers((prev) =>
            prev.filter((f) => f.farmerId !== farmerId),
        );
    };

    const filteredFarmers = farmersList.filter((farmer) =>
        farmer.name.toLowerCase().includes(searchTerm.toLowerCase()),
    );

    const handleSubmit = async () => {
        if (selectedFarmers.length === 0) {
            toast.error('Please select at least one farmer.');
            return;
        }

        if (!membershipId) {
            toast.error('Membership ID is required.');
            return;
        }

        setIsSubmitting(true);
        try {
            const parsedMembershipId = Number(membershipId);

            // currently Triggering API requests for all selected farmers concurrently
            // TODO: request batch assignment of farmers to membership in a single API call if supported by the backend
            const assignmentPromises = selectedFarmers.map((farmer) =>
                OrganizationAssignMembershipToFarmer({
                    businessCode,
                    farmerUserId: farmer.farmerUserId,
                    membershipIds: [parsedMembershipId],
                }),
            );

            const results = await Promise.allSettled(assignmentPromises);

            const failures = results.filter(
                (res) => res.status === 'rejected' || (res.status === 'fulfilled' && !res.value.succeeded),
            );

            if (failures.length === 0) {
                toast.success(
                    `Successfully assigned ${selectedFarmers.length} farmer(s) to membership.`,
                );
                onSuccess();
                onClose();
            } else if (failures.length < selectedFarmers.length) {
                toast.success('Partially assigned farmers with some errors.');
                onSuccess();
                onClose();
            } else {
                toast.error('Failed to assign farmers. Please try again.');
            }
        } catch (error) {
            toast.error('Failed to assign farmers. Please try again.');
            console.error('Failed to assign farmers:', error);
        } finally {
            setIsSubmitting(false);
        }
    };

    const renderDropdownContent = () => {
        if (isLoadingFarmers) {
            return (
                <div className="flex items-center justify-center p-6">
                    <Loader2 className="h-5 w-5 animate-spin text-[#059669]" />
                </div>
            );
        }

        if (filteredFarmers.length === 0) {
            return (
                <p className="p-4 text-center text-[13px] text-[#686868]">
                    No farmers found
                </p>
            );
        }

        return (
            <div className="py-1">
                {filteredFarmers.map((farmer) => {
                    const isSelected = selectedFarmers.some(
                        (f) => f.farmerId === farmer.farmerId,
                    );
                    return (
                        <div
                            key={farmer.farmerId}
                            onClick={() => handleToggleFarmer(farmer)}
                            className="flex cursor-pointer items-center gap-3.5 px-4 py-2.5 transition-colors hover:bg-[#F9FAFB]"
                        >
                            <div
                                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-[6px] border transition-colors ${
                                    isSelected
                                        ? 'border-[#059669] bg-[#059669]'
                                        : 'border-[#D0D5DD] bg-white'
                                }`}
                            >
                                {isSelected && (
                                    <Check
                                        className="h-3.5 w-3.5 text-white"
                                        strokeWidth={3}
                                    />
                                )}
                            </div>

                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#059669] text-[13px] font-semibold text-white">
                                {farmer.name.charAt(0).toUpperCase()}
                            </div>

                            <span className="text-[15px] font-medium text-[#101828]">
                                {farmer.name}
                            </span>
                        </div>
                    );
                })}
            </div>
        );
    };

    return (
        <Drawer isOpen={isOpen} onClose={onClose}>
            <div className="flex h-full flex-col px-6 pb-8">
                {/* Header Icon & Title */}
                <div className="mb-6 flex flex-col items-center gap-2 text-center">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#E6F4ED] text-[#059669]">
                        <svg
                            className="h-6 w-6"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={1.8}
                                d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
                            />
                        </svg>
                    </div>
                    <h2 className="text-[20px] font-semibold text-[#1e1e1e]">
                        Assign Farmers to Membership
                    </h2>
                    <p className="text-[14px] text-[#686868]">
                        Select from a list of farmers to assign to this membership
                    </p>
                </div>

                {/* Form Body */}
                <div className="flex-1 space-y-4 overflow-y-auto">
                    <div className="relative">
                        <label className="mb-1 block text-[13px] font-medium text-[#686868]">
                            Farmers
                        </label>
                        <div
                            className="flex w-full cursor-pointer items-center justify-between rounded-[12px] border border-[#E4E4E6] px-3 py-2.5 text-[14px]"
                            onClick={() => setIsDropdownOpen((prev) => !prev)}
                        >
                            <span className="text-[#989898]">
                                {selectedFarmers.length > 0
                                    ? `${selectedFarmers.length} selected`
                                    : 'Select'}
                            </span>
                            <ChevronDown className="h-4 w-4 text-[#686868]" />
                        </div>

                        {/* Dropdown Menu */}
                        {isDropdownOpen && (
                            <div className="absolute z-20 mt-2 w-full overflow-hidden rounded-[16px] border border-[#EAECF0] bg-white shadow-xl">
                                <div className="border-b border-[#F2F4F7] p-3 pb-2">
                                    <div className="flex items-center gap-2.5 rounded-[12px] border border-[#D0D5DD] px-3.5 py-2.5">
                                        <Search className="h-4 w-4 shrink-0 text-[#667085]" />
                                        <input
                                            type="text"
                                            placeholder="Search"
                                            value={searchTerm}
                                            onChange={(e) =>
                                                setSearchTerm(e.target.value)
                                            }
                                            className="w-full bg-transparent text-[14px] text-[#101828] placeholder-[#667085] outline-none"
                                        />
                                    </div>
                                </div>

                                <div className="max-h-56 overflow-y-auto">
                                    {renderDropdownContent()}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Selected Chips Area */}
                    {selectedFarmers.length > 0 && (
                        <div className="mt-4">
                            <p className="mb-2 text-[13px] text-[#686868]">
                                Selected farmers ({selectedFarmers.length})
                            </p>
                            <div className="flex flex-wrap gap-2">
                                {selectedFarmers.map((farmer) => (
                                    <div
                                        key={farmer.farmerId}
                                        className="flex items-center gap-1.5 rounded-full border border-[#E4E4E6] bg-white px-3 py-1.5 shadow-sm"
                                    >
                                        <div className="flex h-5 w-5 items-center justify-center rounded-full bg-[#059669] text-[10px] text-white">
                                            {farmer.name.charAt(0).toUpperCase()}
                                        </div>
                                        <span className="text-[13px] text-[#1E1E1E]">
                                            {farmer.name}
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                handleRemoveFarmer(farmer.farmerId)
                                            }
                                            className="ml-1 text-[#686868] hover:text-[#1E1E1E]"
                                        >
                                            <X className="h-3.5 w-3.5" />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                {/* Footer Actions */}
                <div className="mt-6 flex gap-3 border-t border-[#E4E4E6] pt-6">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={isSubmitting}
                        className="flex-1 rounded-[12px] border border-[#E4E4E6] bg-white py-3 text-[14px] font-medium text-[#686868] hover:bg-[#F6F6F6] disabled:opacity-50"
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        onClick={() => void handleSubmit()}
                        disabled={isSubmitting || selectedFarmers.length === 0}
                        className="flex flex-1 items-center justify-center gap-2 rounded-[12px] bg-[#059669] py-3 text-[14px] font-medium text-white shadow-[0px_1px_2px_0px_rgba(12,156,111,0.48)] hover:bg-[#047857] disabled:opacity-60"
                    >
                        {isSubmitting && (
                            <Loader2 className="h-4 w-4 animate-spin" />
                        )}
                        Confirm Assignment
                    </button>
                </div>
            </div>
        </Drawer>
    );
};

export default AssignFarmersToMembershipDrawer;