import { Dialog, Transition } from '@headlessui/react';
import { ChevronDown, Map, Pencil, X } from 'lucide-react';
import moment from 'moment';
import { Fragment, useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { useSelector } from 'react-redux';

import { sharedApis } from '@/services/shared';
import { UserProfileResponse } from '@/services/shared/type';
import { selectUser } from '@/states/slices/authReducer';

const formatDate = (dateString?: string | null): string => {
    if (!dateString) return 'N/A';
    const m = moment(dateString);
    return m.isValid() ? m.format('DD MMM YYYY') : dateString;
};

interface EditMembershipModalProps {
    isOpen: boolean;
    onClose: () => void;
    initialValues: {
        membershipName: string;
        membershipType: string;
        state: string;
        lga: string;
    };
    isSaving: boolean;
    onSave: (values: Record<string, string>) => void;
}

const EditMembershipModal = ({
    isOpen,
    onClose,
    initialValues,
    isSaving,
    onSave,
}: EditMembershipModalProps) => {
    const [values, setValues] = useState(initialValues);
    const [openSelect, setOpenSelect] = useState<string | null>(null);

    useEffect(() => {
        if (isOpen) {
            setValues(initialValues);
            setOpenSelect(null);
        }
    }, [isOpen, initialValues]);

    const handleSave = () => {
        if (!values.membershipName.trim()) {
            toast.error('Membership name is required.');
            return;
        }
        onSave(values);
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
                    <div className="fixed inset-0 bg-black bg-opacity-25" />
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
                            <Dialog.Panel className="w-full max-w-[500px] overflow-hidden rounded-[16px] bg-white text-left shadow-xl transition-all">
                                <div className="relative border-b border-[#e4e4e6] px-6 py-4">
                                    <Dialog.Title as="h3" className="text-[18px] font-semibold text-[#1e1e1e]">
                                        Edit Membership Information
                                    </Dialog.Title>
                                    <button
                                        type="button"
                                        onClick={onClose}
                                        className="absolute right-4 top-4 text-[#686868] hover:text-[#1e1e1e]"
                                    >
                                        <X className="h-5 w-5" />
                                    </button>
                                </div>

                                <div className="flex flex-col gap-4 p-6">
                                    <div>
                                        <label className="mb-1 block text-[13px] font-medium text-[#686868]">
                                        Membership Name <span className="text-red-500">*</span>
                                        </label>
                                        <input
                                        type="text"
                                        value={values.membershipName}
                                        onChange={(e) => setValues((v) => ({ ...v, membershipName: e.target.value }))}
                                        className="w-full rounded-[12px] border border-[#e4e4e6] bg-white px-4 py-2.5 text-[13px] text-[#1e1e1e] focus:border-[#059669] focus:outline-none"
                                        />
                                    </div>

                                    <div>
                                        <label className="mb-1 block text-[13px] font-medium text-[#686868]">
                                            Membership Type
                                        </label>
                                        <div className="relative">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                setOpenSelect((prev) => (prev === 'type' ? null : 'type'))
                                                }
                                                className="flex w-full items-center justify-between rounded-[12px] border border-[#e4e4e6] bg-white px-4 py-2.5 text-left text-[13px] text-[#1e1e1e] focus:border-[#059669] focus:outline-none"
                                            >
                                                <span>{values.membershipType || 'Select Type'}</span>
                                                <ChevronDown className="h-4 w-4 text-[#686868]" />
                                            </button>
                                            {openSelect === 'type' && (
                                                <>
                                                    <div
                                                        className="fixed inset-0 z-10"
                                                        onClick={() => setOpenSelect(null)}
                                                    />
                                                    <div className="absolute z-20 mt-1 max-h-48 w-full overflow-y-auto rounded-[12px] border border-[#e4e4e6] bg-white shadow-lg">
                                                        {['Association', 'Cooperative', 'Cluster', 'Union'].map((type) => (
                                                        <button
                                                            key={type}
                                                            type="button"
                                                            onClick={() => {
                                                            setValues((v) => ({ ...v, membershipType: type }));
                                                            setOpenSelect(null);
                                                            }}
                                                            className="w-full px-4 py-2 text-left text-[13px] text-[#1e1e1e] hover:bg-[#f1f1f3]"
                                                        >
                                                            {type}
                                                        </button>
                                                        ))}
                                                    </div>
                                                </>
                                            )}
                                        </div>
                                    </div>

                                    <div>
                                        <label className="mb-1 block text-[13px] font-medium text-[#686868]">State</label>
                                        <input
                                        type="text"
                                        value={values.state}
                                        onChange={(e) => setValues((v) => ({ ...v, state: e.target.value }))}
                                        className="w-full rounded-[12px] border border-[#e4e4e6] bg-white px-4 py-2.5 text-[13px] text-[#1e1e1e] focus:border-[#059669] focus:outline-none"
                                        />
                                    </div>

                                    <div>
                                        <label className="mb-1 block text-[13px] font-medium text-[#686868]">LGA</label>
                                        <input
                                        type="text"
                                        value={values.lga}
                                        onChange={(e) => setValues((v) => ({ ...v, lga: e.target.value }))}
                                        className="w-full rounded-[12px] border border-[#e4e4e6] bg-white px-4 py-2.5 text-[13px] text-[#1e1e1e] focus:border-[#059669] focus:outline-none"
                                        />
                                    </div>
                                </div>

                                <div className="flex justify-end gap-3 border-t border-[#e4e4e6] p-4">
                                    <button
                                        type="button"
                                        onClick={onClose}
                                        disabled={isSaving}
                                        className="rounded-[12px] border border-[#e4e4e6] bg-white px-4 py-2 text-[13px] font-medium text-[#686868] hover:bg-[#f8f8f8]"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleSave}
                                        disabled={isSaving}
                                        className="rounded-[12px] bg-[#059669] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#047857] disabled:opacity-50"
                                    >
                                        {isSaving ? 'Saving...' : 'Save changes'}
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

export const MembershipInfoTab = () => {
    const user = useSelector(selectUser) as { userId?: string; id?: string } | null;
    const userId = user?.userId ?? user?.id ?? '';

    const [profileData, setProfileData] = useState<UserProfileResponse | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isEditOpen, setIsEditOpen] = useState(false);
    const [isSaving, setIsSaving] = useState(false);

    const fetchProfile = useCallback(async () => {
        if (!userId) return;
            setIsLoading(true);
        try {
        const response = await sharedApis.getUserProfile({ userId });
            setProfileData(response.data);
        } catch (error) {
            console.error('Failed to load membership details:', error);
            toast.error('Failed to load membership details');
        } finally {
            setIsLoading(false);
        }
    }, [userId]);

    useEffect(() => {
        void fetchProfile();
    }, [fetchProfile]);

    const membershipInfo = useMemo(() => {
        const mem = profileData?.membership;
        const name = mem?.name ?? 'Green Fields Farmers Association';
        const membershipType = mem?.membershipType ?? 'Association';
        const state = mem?.state ?? 'Oyo State';
        const lga = mem?.lga ?? 'Ibadan North';
        const location = `${state}, ${lga}`;
        const dateJoined = formatDate(mem?.onBoardedOn);

        return { name, membershipType, state, lga, location, dateJoined };
    }, [profileData]);

    const handleSaveDetails = async (values: Record<string, string>) => {
        setIsSaving(true);
        try {
            // TODO: Integrate with real update endpoint when available for membership settings
            // Example:
            // await sharedApis.updateMembershipInfo({ userId, ...values });

            console.log('TODO: Submit Membership details update', values);
            toast.success('Membership information updated successfully');
            setIsEditOpen(false);
            await fetchProfile();
        } catch (error) {
            toast.error('Failed to update membership details');
        } finally {
            setIsSaving(false);
        }
    };

    if (isLoading) {
        return (
        <div className="flex items-center justify-center py-12">
            <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-t-2 border-[#059669]" />
        </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="rounded-[16px] border border-[#e4e4e6] bg-white p-6 shadow-[0px_1px_4px_2px_rgba(0,0,0,0.02)]">
                <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
                    <div className="flex gap-4">
                        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[#f1f1f3] text-[#686868]">
                            <Map className="h-7 w-7" />
                        </div>

                        <div className="space-y-4">
                            <div>
                                <p className="text-[13px] text-[#686868]">Membership Name</p>
                                <h2 className="text-[20px] font-semibold text-[#1e1e1e]">
                                {membershipInfo.name}
                                </h2>
                            </div>

                            <div className="flex flex-wrap gap-12">
                                <div>
                                    <p className="mb-1 text-[13px] text-[#686868]">Membership Type</p>
                                    <p className="text-[14px] font-medium text-[#1e1e1e]">
                                        {membershipInfo.membershipType}
                                    </p>
                                </div>

                                <div>
                                    <p className="mb-1 text-[13px] text-[#686868]">Location</p>
                                    <p className="text-[14px] font-medium text-[#1e1e1e]">
                                        {membershipInfo.location}
                                    </p>
                                </div>

                                <div>
                                    <p className="mb-1 text-[13px] text-[#686868]">Date Joined</p>
                                    <p className="text-[14px] font-medium text-[#1e1e1e]">
                                        {membershipInfo.dateJoined}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={() => setIsEditOpen(true)}
                        className="flex items-center justify-center gap-2 rounded-[16px] border border-[#e4e4e6] bg-white px-4 py-2.5 text-[13px] font-medium text-[#686868] hover:bg-[#f8f8f8]"
                    >
                        <Pencil className="h-4 w-4" />
                        Edit Information
                    </button>
                </div>
            </div>

            <EditMembershipModal
                isOpen={isEditOpen}
                onClose={() => setIsEditOpen(false)}
                initialValues={{
                    membershipName: membershipInfo.name,
                    membershipType: membershipInfo.membershipType,
                    state: membershipInfo.state,
                    lga: membershipInfo.lga,
                }}
                isSaving={isSaving}
                onSave={(vals) => void handleSaveDetails(vals)}
            />
        </div>
    );
};

export default MembershipInfoTab;