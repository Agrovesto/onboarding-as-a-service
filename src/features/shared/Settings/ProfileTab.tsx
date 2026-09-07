import { Dialog, Transition } from '@headlessui/react';
import { ChevronDown, Pencil, X } from 'lucide-react';
import moment from 'moment';
import { Fragment, useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { useSelector } from 'react-redux';

import UploadLiveImageModal from '@/components/farmer/UploadLiveImageModal';
import { sharedApis } from '@/services/shared';
import {
    UserProfileResponse,
    SubAccountType,
    type UpdateProfilePayload,
} from '@/services/shared/type';
import { selectUser } from '@/states/slices/authReducer';
import { selectBusinessCode } from '@/states/slices/businessReducer';

type ProfileRole = 'farmer' | 'agent' | 'membership';

interface ProfileTabProps {
    role: ProfileRole;
}

type EditFieldConfig =
    | { type: 'text'; key: string; label: string; required?: boolean; maxLength?: number }
    | { type: 'select'; key: string; label: string; options: string[]; required?: boolean };

// ---------------------------------------------------------------------------
// Helper Utilities
// ---------------------------------------------------------------------------
const formatDate = (dateString?: string | null): string => {
    if (!dateString) return 'N/A';
    const m = moment(dateString);
    return m.isValid() ? m.format('DD MMMM YYYY') : dateString;
};

const maskId = (value?: string | null): string => {
    if (!value) return 'N/A';
    if (value.length <= 6) return value;
    const start = value.slice(0, 4);
    const end = value.slice(-2);
    const masked = '•'.repeat(value.length - 6);
    return `${start}${masked}${end}`;
};

const getInitials = (name?: string | null): string =>
    name
        ?.trim()
        .split(/\s+/)
        .filter(Boolean)
        .map((part) => part[0])
        .join('')
        .toUpperCase()
        .slice(0, 2) ?? 'U';

const splitFullName = (fullName?: string | null) => {
    if (!fullName) return { firstName: '', middleName: '', lastName: '' };
    const parts = fullName.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return { firstName: '', middleName: '', lastName: '' };
    if (parts.length === 1) return { firstName: parts[0], middleName: '', lastName: '' };
    if (parts.length === 2) return { firstName: parts[0], middleName: '', lastName: parts[1] };
    return {
        firstName: parts[0],
        middleName: parts.slice(1, -1).join(' '),
        lastName: parts[parts.length - 1],
    };
};

const roleToSubAccountType: Record<ProfileRole, SubAccountType> = {
    farmer: SubAccountType.Farmer,
    agent: SubAccountType.Agent,
    membership: SubAccountType.Membership,
};

// ---------------------------------------------------------------------------
// Edit Details Modal
// ---------------------------------------------------------------------------
interface EditModalProps {
    isOpen: boolean;
    onClose: () => void;
    title: string;
    fields: EditFieldConfig[];
    initialValues: Record<string, string>;
    isSaving: boolean;
    onSave: (values: Record<string, string>) => void;
}

const EditDetailsModal = ({
    isOpen,
    onClose,
    title,
    fields,
    initialValues,
    isSaving,
    onSave,
}: EditModalProps) => {
    const [values, setValues] = useState<Record<string, string>>(initialValues);
    const [openSelectKey, setOpenSelectKey] = useState<string | null>(null);

    useEffect(() => {
        if (isOpen) {
            setValues(initialValues);
            setOpenSelectKey(null);
        }
    }, [isOpen, initialValues]);

    const handleSave = () => {
        for (const field of fields) {
            if (field.required && !values[field.key]?.trim()) {
                toast.error(`${field.label} is required`);
                return;
            }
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
                                        {title}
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
                                    {fields.map((field) => (
                                        <div key={field.key}>
                                            <label className="mb-1 block text-[13px] font-medium text-[#686868]">
                                                {field.label} {field.required && <span className="text-red-500">*</span>}
                                            </label>

                                            {field.type === 'text' ? (
                                                <input
                                                    type="text"
                                                    value={values[field.key] ?? ''}
                                                    maxLength={field.maxLength}
                                                    onChange={(e) =>
                                                        setValues((v) => ({ ...v, [field.key]: e.target.value }))
                                                    }
                                                    className="w-full rounded-[12px] border border-[#e4e4e6] bg-white px-4 py-2.5 text-[13px] text-[#1e1e1e] focus:border-[#059669] focus:outline-none"
                                                />
                                            ) : (
                                                <div className="relative">
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            setOpenSelectKey((k) => (k === field.key ? null : field.key))
                                                        }
                                                        className="flex w-full items-center justify-between rounded-[12px] border border-[#e4e4e6] bg-white px-4 py-2.5 text-left text-[13px] focus:border-[#059669] focus:outline-none"
                                                    >
                                                        <span className={values[field.key] ? 'text-[#1e1e1e]' : 'text-[#989898]'}>
                                                            {values[field.key] || 'Select'}
                                                        </span>
                                                        <ChevronDown
                                                            className={`h-4 w-4 text-[#686868] transition-transform ${
                                                                openSelectKey === field.key ? 'rotate-180' : ''
                                                            }`}
                                                        />
                                                    </button>
                                                    {openSelectKey === field.key && (
                                                        <>
                                                            <div
                                                                className="fixed inset-0 z-0"
                                                                onClick={() => setOpenSelectKey(null)}
                                                            />
                                                            <div className="absolute z-10 mt-1 max-h-48 w-full overflow-y-auto rounded-[12px] border border-[#e4e4e6] bg-white shadow-lg">
                                                                {field.options.map((option) => (
                                                                    <button
                                                                        key={option}
                                                                        type="button"
                                                                        onClick={() => {
                                                                            setValues((v) => ({ ...v, [field.key]: option }));
                                                                            setOpenSelectKey(null);
                                                                        }}
                                                                        className="w-full px-4 py-2 text-left text-[13px] text-[#1e1e1e] hover:bg-[#f1f1f3]"
                                                                    >
                                                                        {option}
                                                                    </button>
                                                                ))}
                                                            </div>
                                                        </>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    ))}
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

// ---------------------------------------------------------------------------
// Main Profile Component
// ---------------------------------------------------------------------------
export const ProfileTab = ({ role }: ProfileTabProps) => {
    const user = useSelector(selectUser) as { userId?: string; id?: string } | null;
    const businessCode = useSelector(selectBusinessCode) ?? (import.meta.env.VITE_BSCD as string | undefined) ?? '';
    const userId = user?.userId ?? user?.id ?? '';

    const [profileData, setProfileData] = useState<UserProfileResponse | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isEditOpen, setIsEditOpen] = useState(false);
    const [isUploadImageOpen, setIsUploadImageOpen] = useState(false);
    const [isSaving, setIsSaving] = useState(false);

    const fetchProfile = useCallback(async () => {
        if (!userId) return;
        setIsLoading(true);
        try {
            const response = await sharedApis.getUserProfile({ userId });
            setProfileData(response.data);
        } catch (error) {
            console.error('Failed to load profile settings:', error);
            toast.error('Failed to load profile details');
        } finally {
            setIsLoading(false);
        }
    }, [userId]);

    useEffect(() => {
        void fetchProfile();
    }, [fetchProfile]);

    // Consolidate base object properties and resolve nested model data
const normalizedData = useMemo(() => {
    if (!profileData) return null;
    const {
        farmer,
        agent,
        membership,
        name: profileName,
        gender: profileGender,
        dateOfBirth: profileDob,
        phone: profilePhone,
        email: profileEmail,
        bvn: profileBvn,
        nin: profileNin,
    } = profileData;

    // Personal Information prioritized from base Object
    const name = profileName ?? farmer?.personalInformation.name ?? agent?.name ?? membership?.name ?? 'N/A';
    const gender = profileGender ?? farmer?.personalInformation.gender ?? 'N/A';
    const rawDob = profileDob ?? farmer?.personalInformation.dateOfBirth ?? '';

    const phone = profilePhone ?? farmer?.personalInformation.phoneNumber ?? agent?.phoneNumber ?? membership?.phoneNumber ?? 'N/A';
    const rawPhone = profilePhone ?? farmer?.personalInformation.phoneNumber ?? agent?.phoneNumber ?? membership?.phoneNumber ?? '';

    const email = profileEmail ?? farmer?.personalInformation.email ?? agent?.email ?? membership?.email ?? 'N/A';
    const rawEmail = profileEmail ?? farmer?.personalInformation.email ?? agent?.email ?? membership?.email ?? '';

    const rawBvn = profileBvn ?? farmer?.personalInformation.bvn ?? membership?.bvn ?? '';
    const rawNin = profileNin ?? farmer?.personalInformation.nin ?? membership?.nin ?? '';

    // Secondary & Sub-model Metadata
    const displayId = profileData.userId ?? farmer?.personalInformation.userId ?? agent?.userId ?? membership?.userId ?? 'N/A';
    const avatarUrl = farmer?.personalInformation.farmerImage ?? null;
    const dateRegistered = formatDate(agent?.onBoardedOn ?? membership?.onBoardedOn ?? farmer?.personalInformation.dateRegistered);

    // Location Information
    const state = agent?.state ?? farmer?.location?.state ?? membership?.state ?? 'N/A';
    const lga = agent?.lga ?? farmer?.location?.lga ?? membership?.lga ?? 'N/A';
    const ward = agent?.ward ?? farmer?.location?.ward ?? membership?.ward ?? 'N/A';
    const community = agent?.location ?? farmer?.location?.location ?? membership?.location ?? 'N/A';

    return {
        displayId,
        name,
        gender,
        dob: formatDate(rawDob),
        rawDob,
        phone,
        rawPhone,
        email,
        rawEmail,
        bvn: maskId(rawBvn),
        rawBvn,
        nin: maskId(rawNin),
        rawNin,
        avatarUrl,
        dateRegistered,
        state,
        lga,
        ward,
        community,
        isPhoneVerified: profileData.isPhoneVerified,
    };
}, [profileData]);

    const editFields = useMemo<EditFieldConfig[]>(() => {
        if (role === 'agent') {
            return [
                { type: 'text', key: 'state', label: 'State', required: true },
                { type: 'text', key: 'lga', label: 'Local Government Area', required: true },
                { type: 'text', key: 'ward', label: 'Ward', required: true },
                { type: 'text', key: 'address', label: 'Community / Location', required: true },
            ];
        }
        return [
            { type: 'text', key: 'firstName', label: 'First Name', required: true },
            { type: 'text', key: 'lastName', label: 'Last Name', required: true },
            { type: 'select', key: 'gender', label: 'Gender', options: ['Male', 'Female'], required: true },
            { type: 'text', key: 'dob', label: 'Date of Birth (YYYY-MM-DD)', required: true },
            { type: 'text', key: 'phoneNumber', label: 'Phone Number', required: true },
            { type: 'text', key: 'email', label: 'Email Address' },
            { type: 'text', key: 'bvn', label: 'BVN', maxLength: 11 },
            { type: 'text', key: 'nin', label: 'NIN', maxLength: 11 },
        ];
    }, [role]);

    const handleSaveDetails = async (values: Record<string, string>) => {
        if (!userId) return;
        setIsSaving(true);
        try {
            const { firstName, middleName, lastName } = splitFullName(
                values.firstName && values.lastName ? `${values.firstName} ${values.lastName}` : ''
            );

            const payload: UpdateProfilePayload = {
                userId,
                subAccountType: roleToSubAccountType[role],
                firstName: firstName || undefined,
                middleName: middleName || undefined,
                lastName: lastName || undefined,
                phoneNumber: values.phoneNumber,
                email: values.email || null,
                dob: values.dob,
                bvn: values.bvn || null,
                nin: values.nin || null,
            };

            await sharedApis.updateProfile({ userId, userType: role }, payload);
            toast.success('Profile updated successfully');
            setIsEditOpen(false);
            await fetchProfile();
        } catch (error: unknown) {
            console.error('Failed to save profile changes:', error);
            const axiosError = error as { response?: { data?: { message?: string } } };
            toast.error(axiosError.response?.data?.message ?? 'Failed to update profile');
        } finally {
            setIsSaving(false);
        }
    };

    if (isLoading || !normalizedData) {
        return (
            <div className="flex items-center justify-center py-12">
                <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-t-2 border-[#059669]" />
            </div>
        );
    }

    const { firstName, lastName } = splitFullName(normalizedData.name);
    const initialModalValues: Record<string, string> = {
        firstName,
        lastName,
        gender: normalizedData.gender,
        dob: normalizedData.rawDob,
        phoneNumber: normalizedData.rawPhone,
        email: normalizedData.rawEmail,
        bvn: normalizedData.rawBvn,
        nin: normalizedData.rawNin,
        state: normalizedData.state === 'N/A' ? '' : normalizedData.state,
        lga: normalizedData.lga === 'N/A' ? '' : normalizedData.lga,
        ward: normalizedData.ward === 'N/A' ? '' : normalizedData.ward,
        address: normalizedData.community === 'N/A' ? '' : normalizedData.community,
    };

    return (
        <div className="space-y-6">
            {/* ------------------- AGENT SPECIFIC VIEW ------------------- */}
            {role === 'agent' ? (
                <>
                    <div className="rounded-[16px] border border-[#e4e4e6] bg-white p-6">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-4">
                                {normalizedData.avatarUrl ? (
                                    <img
                                        src={normalizedData.avatarUrl}
                                        alt={normalizedData.name}
                                        className="h-20 w-20 rounded-full object-cover"
                                    />
                                ) : (
                                    <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#f1f1f3]">
                                        <span className="text-[24px] font-medium text-[#686868]">
                                            {getInitials(normalizedData.name)}
                                        </span>
                                    </div>
                                )}
                                <div>
                                    <p className="text-[13px] text-[#686868]">{normalizedData.displayId}</p>
                                    <h2 className="text-[20px] font-semibold text-[#1e1e1e]">{normalizedData.name}</h2>
                                    <div className="mt-3 flex items-center gap-8">
                                        <div>
                                            <p className="mb-1 text-[12px] text-[#686868]">Status</p>
                                            <span
                                                className={`inline-block rounded-full px-3 py-1 text-[12px] font-medium ${
                                                    normalizedData.isPhoneVerified
                                                        ? 'bg-[#d1fae5] text-[#059669]'
                                                        : 'bg-[#fee2e2] text-[#991b1b]'
                                                }`}
                                            >
                                                {normalizedData.isPhoneVerified ? 'Verified' : 'Unverified'}
                                            </span>
                                        </div>
                                        <div>
                                            <p className="mb-1 text-[12px] text-[#686868]">Date Registered</p>
                                            <p className="text-[13px] font-medium text-[#1e1e1e]">
                                                {normalizedData.dateRegistered}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <button
                                type="button"
                                onClick={() => setIsUploadImageOpen(true)}
                                className="flex items-center gap-2 rounded-[16px] border border-[#e4e4e6] bg-white px-4 py-2.5 text-[13px] font-medium text-[#686868] hover:bg-[#f8f8f8]"
                            >
                                <Pencil className="h-4 w-4" />
                                Change image
                            </button>
                        </div>
                    </div>

                    <div className="overflow-hidden rounded-[16px] border border-[#e4e4e6] bg-white">
                        <div className="flex items-center justify-between border-b border-[#e4e4e6] bg-[#f8f8f8] px-6 py-3.5">
                            <h3 className="text-[13px] font-medium text-[#989898]">Location Details</h3>
                            <button
                                type="button"
                                onClick={() => setIsEditOpen(true)}
                                className="flex items-center gap-2 rounded-[12px] border border-[#e4e4e6] bg-white px-3 py-1.5 text-[13px] font-medium text-[#686868] hover:bg-[#f8f8f8]"
                            >
                                <Pencil className="h-3.5 w-3.5" />
                                Edit details
                            </button>
                        </div>
                        <div className="grid grid-cols-1 gap-6 p-6 md:grid-cols-3">
                            <div>
                                <p className="mb-1 text-[13px] text-[#686868]">State</p>
                                <p className="text-[14px] font-medium text-[#1e1e1e]">{normalizedData.state}</p>
                            </div>
                            <div>
                                <p className="mb-1 text-[13px] text-[#686868]">Local Government Area</p>
                                <p className="text-[14px] font-medium text-[#1e1e1e]">{normalizedData.lga}</p>
                            </div>
                            <div>
                                <p className="mb-1 text-[13px] text-[#686868]">Ward</p>
                                <p className="text-[14px] font-medium text-[#1e1e1e]">{normalizedData.ward}</p>
                            </div>
                            <div className="md:col-span-3">
                                <p className="mb-1 text-[13px] text-[#686868]">Community / Location</p>
                                <p className="text-[14px] font-medium text-[#1e1e1e]">{normalizedData.community}</p>
                            </div>
                        </div>
                    </div>
                </>
            ) : (
                /* ------------------- FARMER / MEMBERSHIP PERSONAL INFO VIEW ------------------- */
                <div className="overflow-hidden rounded-[16px] border border-[#e4e4e6] bg-white">
                    <div className="flex items-center justify-between border-b border-[#e4e4e6] bg-[#f8f8f8] px-6 py-3.5">
                        <h3 className="text-[13px] font-medium text-[#989898]">Personal Information</h3>
                        <button
                            type="button"
                            onClick={() => setIsEditOpen(true)}
                            className="flex items-center gap-2 rounded-[12px] border border-[#e4e4e6] bg-white px-3 py-1.5 text-[13px] font-medium text-[#686868] hover:bg-[#f8f8f8]"
                        >
                            <Pencil className="h-3.5 w-3.5" />
                            Edit details
                        </button>
                    </div>

                    <div className="p-6">
                        <div className="mb-8 flex items-center gap-4">
                            {normalizedData.avatarUrl ? (
                                <img
                                    src={normalizedData.avatarUrl}
                                    alt={normalizedData.name}
                                    className="h-20 w-20 rounded-full object-cover"
                                />
                            ) : (
                                <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#f1f1f3]">
                                    <span className="text-[24px] font-medium text-[#686868]">
                                        {getInitials(normalizedData.name)}
                                    </span>
                                </div>
                            )}
                            <div className="flex flex-col gap-1">
                                <span className="text-[13px] text-[#686868]">{normalizedData.displayId}</span>
                                <h2 className="text-[20px] font-semibold text-[#1e1e1e]">{normalizedData.name}</h2>
                            </div>
                            <button
                                type="button"
                                onClick={() => setIsUploadImageOpen(true)}
                                className="ml-2 rounded-[12px] border border-[#e4e4e6] bg-white px-4 py-2 text-[13px] font-medium text-[#686868] hover:bg-[#f8f8f8]"
                            >
                                Update image
                            </button>
                        </div>

                        <div className="grid grid-cols-1 gap-y-6 md:grid-cols-3">
                            <div>
                                <p className="mb-1 text-[13px] text-[#686868]">Gender</p>
                                <p className="text-[14px] font-medium text-[#1e1e1e]">{normalizedData.gender}</p>
                            </div>
                            <div>
                                <p className="mb-1 text-[13px] text-[#686868]">Date of Birth</p>
                                <p className="text-[14px] font-medium text-[#1e1e1e]">{normalizedData.dob}</p>
                            </div>
                            <div>
                                <p className="mb-1 text-[13px] text-[#686868]">Phone Number</p>
                                <div className="flex items-center gap-2">
                                    <span className="text-[14px] font-medium text-[#1e1e1e]">{normalizedData.phone}</span>
                                    <span
                                        className={`inline-block rounded-full px-3 py-1 text-[12px] font-medium ${
                                            normalizedData.isPhoneVerified
                                                ? 'bg-[#d1fae5] text-[#059669]'
                                                : 'bg-[#fee2e2] text-[#991b1b]'
                                        }`}
                                    >
                                        {normalizedData.isPhoneVerified ? 'Verified' : 'Unverified'}
                                    </span>
                                </div>
                            </div>
                            <div>
                                <p className="mb-1 text-[13px] text-[#686868]">Email Address</p>
                                <p className="text-[14px] font-medium text-[#1e1e1e]">{normalizedData.email}</p>
                            </div>
                            <div>
                                <p className="mb-1 text-[13px] text-[#686868]">BVN</p>
                                <p className="text-[14px] font-medium text-[#1e1e1e]">{normalizedData.bvn}</p>
                            </div>
                            <div>
                                <p className="mb-1 text-[13px] text-[#686868]">NIN</p>
                                <p className="text-[14px] font-medium text-[#1e1e1e]">{normalizedData.nin}</p>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Edit Details Modal */}
            <EditDetailsModal
                isOpen={isEditOpen}
                onClose={() => setIsEditOpen(false)}
                title={role === 'agent' ? 'Edit Location Details' : 'Edit Personal Information'}
                fields={editFields}
                initialValues={initialModalValues}
                isSaving={isSaving}
                onSave={(values) => void handleSaveDetails(values)}
            />

            {/* Upload Image Modal */}
            {businessCode && (
                <UploadLiveImageModal
                    isOpen={isUploadImageOpen}
                    onClose={() => setIsUploadImageOpen(false)}
                    businessCode={businessCode}
                    farmerId={normalizedData.displayId}
                    onSuccess={() => {
                        setIsUploadImageOpen(false);
                        toast.success('Image updated successfully');
                        void fetchProfile();
                    }}
                />
            )}
        </div>
    );
};

export default ProfileTab;