import { Dialog, Transition } from '@headlessui/react';
import { Camera, ChevronDown, Pencil, Trash2, X } from 'lucide-react';
import moment from 'moment';
import { Fragment, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { useSelector } from 'react-redux';

import UploadLiveImageModal from '@/components/farmer/UploadLiveImageModal';
import { getMembershipTypes } from '@/services/agent';
import { sharedApis } from '@/services/shared';
import {
    AgentInformation,
    CooperativeInformation,
    UserProfileResponse,
    SubAccountType,
    type UpdateProfilePayload,
} from '@/services/shared/type'; // see shared-profile-api.additions.ts — merge these in
import {
    selectActiveOrganization,
    selectActiveRole,
    selectRoles,
    selectUser,
} from '@/states/slices/authReducer';
import { selectBusinessCode } from '@/states/slices/businessReducer';
import { getEffectiveRole, roleDisplayLabel, UserType } from '@/utils/functions/Enums';


/**
 * ProfilePage
 * ------------------------------------------------------------------
 * One page that renders the correct "Profile" view for whoever is
 * signed in — Organization, Membership, Agent, or Farmer — backed by
 * the real GET /api/v2/profile/user-profile (sharedApis.getUserProfile)
 * and POST /api/Business/update-profile (sharedApis.updateProfile)
 * endpoints.
 * ------------------------------------------------------------------
 */

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type ProfileRole = 'organization' | 'membership' | 'agent' | 'farmer';

interface ProfileField {
    label: string;
    value: string | null | undefined;
}

interface ProfileStat {
    label: string;
    value: string;
}

interface LinkedMembership {
    id: string;
    membershipName: string;
    membershipId: string;
    dateAssigned: string;
    statusLabel: string;
}

export interface EntityProfile {
    role: ProfileRole;
    userId: string;
    idLabel: string;
    name: string;
    imageUrl?: string | null;
    status: 'Active' | 'Inactive';
    dateRegistered: string;
    level?: string;
    location?: string;

    stats?: ProfileStat[];

    primaryInfo: {
        title: string;
        fields: ProfileField[];
    };

    representativeInfo?: ProfileField[];
    locationInfo?: ProfileField[];
    linkedMemberships?: LinkedMembership[];

    canEditPrimaryInfo: boolean;
    canEditLocation: boolean;
    canUploadLiveImage?: boolean;

    // Raw values kept around so "Edit details" can prefill + round-trip
    // fields the read view doesn't otherwise expose.
    raw: {
        gender?: string | null;
        dateOfBirth?: string | null;
        email?: string | null;
        phone?: string | null;
        bvn?: string | null;
        nin?: string | null;
        isNinVerified?: boolean;
        state?: string | null;
        lga?: string | null;
        ward?: string | null;
        address?: string | null;
        subAccountId?: number;
        organizationCode?: string | null;
        membershipType?: string | null;
    };
}

// ---------------------------------------------------------------------------
// Small shared presentational pieces
// ---------------------------------------------------------------------------

const formatDate = (dateString: string | undefined | null): string => {
    if (!dateString) return 'N/A';
    const m = moment(dateString);
    return m.isValid() ? m.format('DD MMM YYYY') : dateString;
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

const handleRemoveMembership = (id: string) => {
    //TODO: sortout remove memebership
};

const maskId = (value: string | null | undefined): string | null => {
    if (!value) return null;
    if (value.length <= 6) return value;
    
    const start = value.slice(0, 4);
    const end = value.slice(-2);
    const masked = '•'.repeat(value.length - 6);

    return `${start}${masked}${end}`;
};

const StatusPill = ({ status }: { status: 'Active' | 'Inactive' }) => (
    <div
        className={`${
        status === 'Active' ? 'bg-[#d1fae5] text-[#059669]' : 'bg-[#fee2e2] text-[#dc2626]'
        } px-3 py-1 rounded-full text-[13px] font-medium w-fit`}
    >
        {status}
    </div>
);

const InfoField = ({ field }: { field: ProfileField }) => (
    <div>
        <p className="text-[#686868] text-[13px] mb-1">{field.label}</p>
        <p className="text-[#1e1e1e] text-[14px] font-medium">{field.value ?? 'N/A'}</p>
    </div>
);

const InfoCard = ({
    title,
    fields,
    editable,
    cols=3,
    onEdit,
}: {
    title: string;
    fields: ProfileField[];
    editable?: boolean;
    cols?: number;
    onEdit?: () => void;
}) => (
    <div className="bg-white border border-[#e4e4e6] rounded-[16px]">
        <div
        className={`rounded-t-[16px] bg-[#F8F8F8] px-6 py-3 border-b border-[#e4e4e6] ${
            editable ? 'flex items-center justify-between' : ''
        }`}
        >
            <h3 className="text-[#989898] text-sm">{title}</h3>
            {editable && (
                <button
                type="button"
                onClick={onEdit}
                className="flex items-center gap-2 px-[16px] py-[10px] bg-white border border-[#e4e4e6] rounded-[16px] text-[#686868] text-[13px] font-medium hover:bg-[#f1f1f3] transition-colors"
                >
                <Pencil className="w-4 h-4" />
                Edit details
                </button>
            )}
        </div>
        <div className={`p-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-${cols}`}>
            {fields.map((field) => (
                <InfoField key={field.label} field={field} />
            ))}
        </div>
    </div>
);

const LinkedMembershipsCard = ({ memberships }: { memberships: LinkedMembership[] }) => (
    <div className="bg-white border border-[#e4e4e6] rounded-[16px]">
        <div className="rounded-t-[16px] bg-[#f8f8f8] px-4 py-3 border-b border-[#e4e4e6]">
            <h3 className="text-[#1e1e1e] text-[16px] font-semibold">
                Membership Information ({memberships.length})
            </h3>
        </div>
        {memberships.length === 0 ? (
        <div className="text-center py-8">
            <p className="text-[#686868] text-[13px]">No linked records found</p>
        </div>
        ) : (
        <div className="space-y-4 p-6">
            {memberships.map((membership) => (
                <div key={membership.id} className="border border-[#e4e4e6] rounded-[12px] p-4 flex justify-between">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                            <p className="text-[#686868] text-[13px]">Assigned Membership</p>
                            <p className="text-[#1e1e1e] font-medium text-[14px]">{membership.membershipName}</p>
                            <p className="text-[#686868] text-[12px] mt-2">Membership ID</p>
                            <p className="text-[#1e1e1e] font-medium text-[14px]">{membership.membershipId}</p>
                        </div>
                        <div>
                            <p className="text-[#686868] text-[13px]">Date Assigned</p>
                            <p className="text-[#1e1e1e] font-medium text-[14px]">
                            {formatDate(membership.dateAssigned)}
                            </p>
                        </div>
                        <div>
                            <p className="text-[#686868] text-[13px]">Status in Membership</p>
                            <p className="text-[#1e1e1e] font-medium text-[14px]">{membership.statusLabel}</p>
                        </div>
                    </div>
                    <button type="button" onClick={() => handleRemoveMembership(membership.id)} className='text-[#FF383C] flex gap-2 items-center text-sm'>
                        <Trash2 color='#FF383C' width={16} height={16}/>
                        Remove
                    </button>
                </div>
            ))}
        </div>
        )}
    </div>
);

// ---------------------------------------------------------------------------
// Generic "edit details" modal — text/select fields, shared by all four profile roles.
// ---------------------------------------------------------------------------

type EditFieldConfig =
    | { type: 'text'; key: string; label: string; required?: boolean; maxLength?: number }
    | { type: 'select'; key: string; label: string; options: string[]; required?: boolean };

interface GenericEditModalProps {
    isOpen: boolean;
    onClose: () => void;
    title: string;
    description: string;
    fields: EditFieldConfig[];
    initialValues: Record<string, string>;
    isSaving?: boolean;
    onSave: (values: Record<string, string>) => void;
}

const GenericEditModal = ({
    isOpen,
    onClose,
    title,
    description,
    fields,
    initialValues,
    isSaving = false,
    onSave,
}: GenericEditModalProps) => {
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
                    <div className="flex min-h-full items-center justify-center p-4 text-center">
                        <Transition.Child
                        as={Fragment}
                        enter="ease-out duration-300"
                        enterFrom="opacity-0 scale-95"
                        enterTo="opacity-100 scale-100"
                        leave="ease-in duration-200"
                        leaveFrom="opacity-100 scale-100"
                        leaveTo="opacity-0 scale-95"
                        >
                        <Dialog.Panel className="w-full max-w-[539px] transform overflow-auto rounded-[16px] bg-white text-left align-middle shadow-xl transition-all">
                            <div className="px-[16px] py-[24px] relative">
                            <button
                                type="button"
                                onClick={onClose}
                                className="absolute top-4 right-4 text-[#686868] hover:text-[#1e1e1e] transition-colors"
                            >
                                <X className="w-5 h-5" />
                            </button>

                            <Dialog.Title as="h3" className="text-[#1e1e1e] text-[20px] font-semibold text-center mb-2 mt-6">
                                {title}
                            </Dialog.Title>
                            <p className="text-[#686868] text-[16px] text-center mb-2">{description}</p>
                            </div>

                            <div className="pb-6 bg-[#fcfcfc] p-[16px] border-t border-[#e4e4e6] flex flex-col gap-4">
                            {fields.map((field) => (
                                <div key={field.key}>
                                <label className="block text-[14px] font-medium text-[#686868] mb-2">
                                    {field.label} {field.required && <span className="text-red-500">*</span>}
                                </label>

                                {field.type === 'text' ? (
                                    <input
                                    type="text"
                                    value={values[field.key] ?? ''}
                                    maxLength={field.maxLength}
                                    onChange={(e) => setValues((v) => ({ ...v, [field.key]: e.target.value }))}
                                    className="w-full bg-white border border-[#e4e4e6] rounded-[12px] px-4 py-3 text-[13px] text-[#1e1e1e] focus:outline-none focus:border-[#059669]"
                                    />
                                ) : (
                                    <div className="relative">
                                    <button
                                        type="button"
                                        onClick={() =>
                                        setOpenSelectKey((k) => (k === field.key ? null : field.key))
                                        }
                                        className="w-full bg-white border border-[#e4e4e6] rounded-[12px] px-4 py-3 flex items-center justify-between text-left focus:outline-none focus:border-[#059669]"
                                    >
                                        <span className={values[field.key] ? 'text-[#1e1e1e]' : 'text-[#989898]'}>
                                        {values[field.key] || 'Select'}
                                        </span>
                                        <ChevronDown
                                        className={`w-4 h-4 text-[#686868] transition-transform ${
                                            openSelectKey === field.key ? 'rotate-180' : ''
                                        }`}
                                        />
                                    </button>
                                    {openSelectKey === field.key && (
                                        <div className="absolute z-10 w-full mt-2 bg-white border border-[#e4e4e6] rounded-[12px] shadow-lg max-h-48 overflow-y-auto">
                                        {field.options.map((option) => (
                                            <button
                                            key={option}
                                            type="button"
                                            onClick={() => {
                                                setValues((v) => ({ ...v, [field.key]: option }));
                                                setOpenSelectKey(null);
                                            }}
                                            className="w-full text-left px-4 py-2 hover:bg-[#f1f1f3] text-[13px] text-[#1e1e1e]"
                                            >
                                            {option}
                                            </button>
                                        ))}
                                        </div>
                                    )}
                                    </div>
                                )}
                                </div>
                            ))}
                            </div>

                            <div className="flex gap-3 p-[16px] border-t border-[#EFEFF3]">
                            <button
                                type="button"
                                onClick={onClose}
                                disabled={isSaving}
                                className="flex-1 px-4 py-[10px] bg-white border border-[#e4e4e6] rounded-[16px] text-[#686868] text-[14px] font-medium hover:bg-[#f1f1f3] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                onClick={handleSave}
                                disabled={isSaving}
                                className="flex-1 px-4 py-2 bg-[#059669] rounded-[16px] text-white text-[14px] font-medium hover:bg-[#047857] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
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
// Role -> profile-role mapping
// ---------------------------------------------------------------------------

const roleToProfileRole = (role: UserType | undefined): ProfileRole => {
    switch (role) {
        case UserType.ORGANIZATION:
            return 'organization';
        case UserType.MEMBERSHIP:
            return 'membership';
        case UserType.AGENT:
            return 'agent';
        case UserType.FARMER:
        default:
            return 'farmer';
    }
};

const profileRoleToSubAccountType: Record<ProfileRole, SubAccountType> = {
    farmer: SubAccountType.Farmer,
    agent: SubAccountType.Agent,
    membership: SubAccountType.Membership,
    organization: SubAccountType.Organization,
};

// ---------------------------------------------------------------------------
// GET adapter — turns the real UserProfileResponse into EntityProfile
// ---------------------------------------------------------------------------

const splitFullName = (fullName: string | null | undefined): { firstName: string; middleName: string; lastName: string } => {
    if (!fullName) return { firstName: '', middleName: '', lastName: '' };
    
    const parts = fullName.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return { firstName: '', middleName: '', lastName: '' };
    if (parts.length === 1) return { firstName: parts[0], middleName: '', lastName: '' };
    if (parts.length === 2) return { firstName: parts[0], middleName: '', lastName: parts[1] };
    
    return { firstName: parts[0], middleName: parts.slice(1, -1).join(' '), lastName: parts[parts.length - 1] };
};

function mapUserProfileToEntityProfile(profile: UserProfileResponse, role: ProfileRole): EntityProfile {
    const topLevel = profile as unknown as {
        userId: string;
        name: string | null;
        gender?: string | null;
        dateOfBirth?: string | null;
        email: string | null;
        phone: string;
        nin: string | null;
        bvn: string | null;
        isNinVerified?: boolean;
    };

    // FARMER PROFILE
    if (role === 'farmer' && profile.farmer) {
        const f = profile.farmer;
        const personal = f.personalInformation;
        const linkedMemberships: LinkedMembership[] = (f.cooperativeInformation ?? []).map(
            (coop: CooperativeInformation) => ({
                id: String(coop.cooperativeId),
                membershipName: coop.cooperativeName,
                membershipId: `COOP-${coop.cooperativeId}`,
                dateAssigned: coop.dateAdded,
                statusLabel: 'Active Member',
            })
        );

        return {
            role,
            userId: personal.userId,
            idLabel: personal.userId,
            name: personal.name,
            imageUrl: personal.farmerImage,
            status: personal.isActive ? 'Active' : 'Inactive',
            dateRegistered: personal.dateRegistered,
            level: personal.farmerLevel,
            primaryInfo: {
                title: 'Personal Information',
                fields: [
                    { label: 'Gender', value: personal.gender },
                    { label: 'Date of Birth', value: formatDate(personal.dateOfBirth) },
                    { label: 'Phone Number', value: personal.phoneNumber },
                    { label: 'Email Address', value: personal.email },
                    { label: 'BVN', value: maskId(personal.bvn) },
                    { label: 'NIN', value: maskId(personal.nin) },
                ],
            },
            locationInfo: [
                { label: 'State', value: f.location?.state },
                { label: 'Local Government Area', value: f.location?.lga },
                { label: 'Ward', value: f.location?.ward },
                { label: 'Community / Location', value: f.location?.location },
            ],
            linkedMemberships,
            canEditPrimaryInfo: true,
            canEditLocation: true,
            canUploadLiveImage: true,
            raw: {
                gender: personal.gender,
                dateOfBirth: personal.dateOfBirth,
                email: personal.email,
                phone: personal.phoneNumber,
                bvn: personal.bvn,
                nin: personal.nin,
                state: f.location?.state,
                lga: f.location?.lga,
                ward: f.location?.ward,
                address: f.location?.location,
            },
        };
    }

    // AGENT PROFILE
    if (role === 'agent') {
        const ag = profile.agent;
        const name = ag?.name || topLevel.name || 'N/A';
        const userId = ag?.userId || topLevel.userId || '';
        const phone = ag?.phoneNumber || topLevel.phone || '';
        const email = ag?.email ?? topLevel.email;
        const dateRegistered = ag?.onBoardedOn || '';

        return {
            role,
            userId,
            idLabel: userId,
            name,
            status: 'Active',
            dateRegistered,
            primaryInfo: {
                title: 'Personal Information',
                fields: [
                    { label: 'Gender', value: topLevel.gender },
                    { label: 'Date of Birth', value: formatDate(topLevel.dateOfBirth) },
                    { label: 'Phone Number', value: phone },
                    { label: 'Email Address', value: email },
                    { label: 'BVN', value: maskId(topLevel.bvn) },
                    { label: 'NIN', value: maskId(topLevel.nin) },
                ],
            },
            locationInfo: [
                { label: 'State', value: ag?.state },
                { label: 'Local Government Area', value: ag?.lga },
                { label: 'Ward', value: ag?.ward },
                { label: 'Community / Location', value: ag?.location },
            ],
            canEditPrimaryInfo: true,
            canEditLocation: false,
            raw: {
                gender: topLevel.gender,
                dateOfBirth: topLevel.dateOfBirth,
                email,
                phone,
                bvn: topLevel.bvn,
                nin: topLevel.nin,
                state: ag?.state,
                lga: ag?.lga,
                ward: ag?.ward,
                address: ag?.location,
            },
        };
    }

    // MEMBERSHIP PROFILE
    if (role === 'membership') {
        const mb = profile.membership;
        const name = mb?.name ?? topLevel.name ?? 'N/A';
        const userId = mb?.userId ?? topLevel.userId ?? '';
        const dateRegistered = mb?.onBoardedOn ?? '';
        const locationDisplay = mb?.state && mb.location ? `${mb.state}, ${mb.location}` : mb?.state ?? mb?.location ?? '';

        const leaderFullName = mb
            ? [mb.membershipLeaderFirstName, mb.membershipLeaderMiddleName, mb.membershipLeaderLastName]
                .filter(Boolean)
                .join(' ')
            : '';

        return {
            role,
            userId,
            idLabel: userId,
            name,
            status: 'Active',
            dateRegistered,
            location: locationDisplay,
            stats: mb
                ? [
                    { label: 'Total Farmers', value: (mb.totalFarmers ?? 0).toLocaleString() },
                    { label: 'Active Agents', value: (mb.agentIds?.length ?? 0).toString() },
                    { label: 'Active Finance', value: '-' },
                ]
                : undefined,
            primaryInfo: {
                title: 'Membership Information',
                fields: [
                    { label: 'Membership Name', value: name },
                    { label: 'Membership Type', value: mb?.membershipType },
                    { label: 'Membership ID', value: '-' },
                    { label: 'CAC ID', value: '-' },
                    { label: 'Date Registered', value: formatDate(dateRegistered) },
                ],
            },
            representativeInfo: mb
                ? [
                    { label: 'Full Name', value: leaderFullName || 'N/A' },
                    { label: 'Email Address', value: mb.email },
                    { label: 'Phone Number', value: mb.phoneNumber },
                ]
                : undefined,
            locationInfo: mb
                ? [
                    { label: 'State', value: mb.state },
                    { label: 'LGA', value: mb.lga },
                    { label: 'Address', value: mb.location },
                ]
                : undefined,
            canEditPrimaryInfo: false,
            canEditLocation: false,
            raw: {
                email: mb?.email ?? topLevel.email,
                phone: mb?.phoneNumber ?? topLevel.phone,
                state: mb?.state,
                lga: mb?.lga,
                ward: mb?.ward,
                address: mb?.location,
                membershipType: mb?.membershipType,
            },
        };
    }

    // FALLBACK / ORGANIZATION PROFILE
    const TITLE_BY_ROLE: Record<string, string> = {
        organization: 'Organization Information',
    };

    const title = TITLE_BY_ROLE[role] ?? 'Personal Information';

    return {
        role,
        userId: topLevel.userId,
        idLabel: topLevel.userId,
        name: topLevel.name ?? 'N/A',
        status: 'Active',
        dateRegistered: '',
        primaryInfo: {
            title,
            fields: [
                { label: `${title.split(' ')[0]} Name`, value: topLevel.name },
                { label: 'Phone Number', value: topLevel.phone },
                { label: 'Email Address', value: topLevel.email },
            ],
        },
        canEditPrimaryInfo: true,
        canEditLocation: false,
        raw: {
            gender: topLevel.gender,
            dateOfBirth: topLevel.dateOfBirth,
            email: topLevel.email,
            phone: topLevel.phone,
            bvn: topLevel.bvn,
            nin: topLevel.nin,
            isNinVerified: topLevel.isNinVerified,
        },
    };
}

const editModalCopy: Record<ProfileRole, { title: string; description: string }> = {
    organization: {
        title: 'Edit Organization Profile',
        description: "Update your organization's information. Changes will be reflected across your organization's profile and records.",
    },
    membership: {
        title: 'Edit Membership Profile',
        description: "Update your membership's information. Changes will be reflected across your membership's profile and records.",
    },
    agent: {
        title: 'Edit Agent Profile',
        description: "Update your agent's information. Changes will be reflected across your agent's profile and records.",
    },
    farmer: {
        title: 'Edit Farmer Profile',
        description: "Update your personal information. Changes will be reflected across your profile and records.",
    },
};

// ---------------------------------------------------------------------------
// Main page
// ---------------------------------------------------------------------------

const ProfilePage = () => {
    const user = useSelector(selectUser) as { userId?: string; id?: string; name?: string } | null;
    const roles = useSelector(selectRoles);
    const activeRole = useSelector(selectActiveRole);
    const effectiveRole = getEffectiveRole(roles, activeRole);
    const profileRole = useMemo(() => roleToProfileRole(effectiveRole), [effectiveRole]);
    const businessCode = useSelector(selectBusinessCode) ?? (import.meta.env.VITE_BSCD as string | undefined) ?? '';
    const userId = user?.userId ?? user?.id ?? '';

    const [profile, setProfile] = useState<EntityProfile | null>(null);
    const [membershipTypes, setMembershipTypes] = useState<Array<string | { name?: string; label?: string; value?: string }>>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isEditOpen, setIsEditOpen] = useState(false);
    const [isUploadImageOpen, setIsUploadImageOpen] = useState(false);
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        const fetchMembershipTypes = async () => {
            if (!businessCode) return;
            try {
                const response = await getMembershipTypes({ businessCode });
                const { data } = response;
                setMembershipTypes(Array.isArray(data) ? data : []);
            } catch (error) {
                console.error('Error fetching membership types:', error);
                setMembershipTypes([]);
            }
        };
        void fetchMembershipTypes();
    }, [businessCode]);

    const membershipTypeOptions = useMemo(() => {
        return membershipTypes.map((item) => {
            if (typeof item === 'string') return item;
            return item.name || item.label || item.value || '';
        }).filter(Boolean);
    }, [membershipTypes]);

    const editFieldsForRole = useMemo<Record<ProfileRole, EditFieldConfig[]>>(() => ({
        organization: [
            { type: 'text', key: 'subAccountName', label: 'Organization Name', required: true },
            { type: 'text', key: 'phoneNumber', label: 'Phone Number' },
            { type: 'text', key: 'email', label: 'Email Address' },
        ],
        membership: [
            { type: 'text', key: 'subAccountName', label: 'Membership Name', required: true },
            { type: 'select', key: 'membershipType', label: 'Membership Type', options: membershipTypeOptions, required: true },
            { type: 'text', key: 'cacId', label: 'CAC ID', required: false },
        ],
        agent: [
            { type: 'text', key: 'firstName', label: 'First Name', required: true },
            { type: 'text', key: 'lastName', label: 'Last Name', required: true },
            { type: 'select', key: 'gender', label: 'Gender', options: ['Male', 'Female', 'Other'], required: true },
            { type: 'text', key: 'dob', label: 'Date of Birth', required: true },
            { type: 'text', key: 'phoneNumber', label: 'Phone Number', required: true },
            { type: 'text', key: 'email', label: 'Email Address' },
        ],
        farmer: [
            { type: 'text', key: 'firstName', label: 'First Name', required: true },
            { type: 'text', key: 'lastName', label: 'Last Name', required: true },
            { type: 'select', key: 'gender', label: 'Gender', options: ['Male', 'Female', 'Other'], required: true },
            { type: 'text', key: 'dob', label: 'Date of Birth', required: true },
            { type: 'text', key: 'phoneNumber', label: 'Phone Number', required: true },
            { type: 'text', key: 'email', label: 'Email Address' },
            { type: 'text', key: 'bvn', label: 'BVN', maxLength: 11 },
            { type: 'text', key: 'nin', label: 'NIN', maxLength: 11 },
        ],
    }), [membershipTypeOptions]);

    const fetchProfile = async (): Promise<void> => {
        if (!userId) return;
        setIsLoading(true);
        try {
            const response = await sharedApis.getUserProfile({ userId });
            setProfile(mapUserProfileToEntityProfile(response.data, profileRole));
        } catch (error: unknown) {
            console.error('Failed to load profile', error);
            toast.error('Failed to load profile');
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        void fetchProfile();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [userId, profileRole]);

    const handleGenericSave = async (values: Record<string, string>) => {
        if (!profile) return;
        setIsSaving(true);
        try {
            const { firstName, middleName, lastName } = values.subAccountName
                ? splitFullName(values.subAccountName)
                : { firstName: values.firstName || '', middleName: values.middleName || '', lastName: values.lastName || '' };

            const payload: UpdateProfilePayload = {
                subAccountId: profile.raw.subAccountId ?? 0,
                userId: profile.userId,
                subAccountType: profileRoleToSubAccountType[profile.role],
                subAccountName: values.subAccountName,
                firstName,
                middleName,
                lastName,
                phoneNumber: values.phoneNumber,
                email: values.email || null,
                dob: values.dob,
                bvn: values.bvn || null,
                nin: values.nin || null,
                organizationCode: profile.raw.organizationCode ?? undefined,
            };

            await sharedApis.updateProfile({ userId: profile.userId, userType: profile.role }, payload);
            toast.success('Changes saved successfully');
            setIsEditOpen(false);
            await fetchProfile();
        } catch (error: unknown) {
            console.error('Failed to save profile', error);
            const axiosError = error as { response?: { data?: { message?: string } } };
            toast.error(axiosError.response?.data?.message ?? 'Failed to save changes');
        } finally {
            setIsSaving(false);
        }
    };

    if (isLoading || !profile) {
        return (
            <div className="w-full p-4">
                <div className="bg-white border border-[#e4e4e6] rounded-[16px] p-4">
                    <div className="flex items-center justify-center py-12">
                        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-[#059669]" />
                    </div>
                </div>
            </div>
        );
    }

    const { firstName, middleName, lastName } = splitFullName(profile.name);
    const initialEditValues: Record<string, string> = {
        subAccountName: profile.name,
        firstName,
        middleName,
        lastName,
        gender: profile.raw.gender ?? '',
        dob: profile.raw.dateOfBirth ?? '',
        phoneNumber: profile.raw.phone ?? '',
        email: profile.raw.email ?? '',
        bvn: profile.raw.bvn ?? '',
        nin: profile.raw.nin ?? '',
        membershipType: profile.raw.membershipType ?? '',
    };

    return (
        <div className="w-full p-4 space-y-6">
            <div>
                <h1 className="text-[#1e1e1e] text-[20px] font-semibold mb-1">Profile</h1>
                <p className="text-[#686868] text-[13px]">
                    View and manage {roleDisplayLabel[effectiveRole] ?? 'your'} information and records.
                </p>
            </div>

            {/* Summary card */}
            <div className="bg-white border border-[#e4e4e6] rounded-[16px] p-6">
                <div className="flex flex-col gap-4 lg:flex-row items-center justify-between pb-4">
                    <div className="flex items-center gap-6">
                        {profile.imageUrl ? (
                            <img src={profile.imageUrl} alt={profile.name} className="w-16 h-16 rounded-full object-cover" />
                        ) : (
                            <div className="h-16 w-16 rounded-full bg-[#f1f1f3] flex items-center justify-center">
                                <span className="text-[#686868] text-[22px] font-medium">{getInitials(profile.name)}</span>
                            </div>
                        )}
                        <div>
                            <p className="text-[#686868] text-[13px] mb-1">{profile.idLabel}</p>
                            <h2 className="text-[#1e1e1e] text-[20px] font-semibold">{profile.name}</h2>
                        </div>
                    </div>

                    {profile.canUploadLiveImage ? (
                        <button
                            type="button"
                            onClick={() => setIsUploadImageOpen(true)}
                            className="flex lg:w-auto w-full items-center justify-center gap-2 px-4 py-[10px] bg-white border border-[#e4e4e6] rounded-[16px] text-[#686868] text-[13px] font-medium hover:bg-[#f1f1f3] transition-colors"
                        >
                            <Camera className="w-4 h-4" />
                            Upload live image
                        </button>
                    ) : (
                        <button
                            type="button"
                            onClick={() => setIsEditOpen(true)}
                            className="flex items-center gap-2 px-4 py-[10px] bg-white border border-[#e4e4e6] rounded-[16px] text-[#686868] text-[13px] font-medium hover:bg-[#f1f1f3] transition-colors"
                        >
                            <Pencil className="w-4 h-4" />
                            Edit details
                        </button>
                    )}
                </div>

                <div className="flex flex-wrap items-center gap-8 pt-2 border-t border-[#efeff3]">
                    <div className="flex items-start gap-[7px] flex-col">
                        <p className="text-[#686868] text-[13px]">Status</p>
                        <StatusPill status={profile.status} />
                    </div>
                    {profile.location && (
                        <div className="flex items-start gap-[7px] flex-col">
                            <p className="text-[#686868] text-[13px]">Location</p>
                            <p className="text-[#1e1e1e] text-[13px] font-medium">{profile.location}</p>
                        </div>
                    )}
                    {profile.level && (
                        <div className="flex items-start gap-[7px] flex-col">
                            <p className="text-[#686868] text-[13px]">Level</p>
                            <p className="text-[#1e1e1e] text-[13px] font-medium">{profile.level}</p>
                        </div>
                    )}
                    {profile.dateRegistered && (
                        <div className="flex items-start gap-[7px] flex-col">
                            <p className="text-[#686868] text-[13px]">Date Registered</p>
                            <p className="text-[#1e1e1e] text-[13px] font-medium">{formatDate(profile.dateRegistered)}</p>
                        </div>
                    )}
                </div>
            </div>

            {profile.stats && <InfoCard title="Summary" fields={profile.stats} cols={3} />}

            <InfoCard
                title={profile.primaryInfo.title}
                fields={profile.primaryInfo.fields}
                editable={profile.canEditPrimaryInfo}
                onEdit={() => setIsEditOpen(true)}
            />

            {profile.representativeInfo && (
                <InfoCard title="Representative Information" fields={profile.representativeInfo} />
            )}

            {profile.locationInfo && (
                <InfoCard title="Location Details" fields={profile.locationInfo} />
            )}

            {profile.linkedMemberships && <LinkedMembershipsCard memberships={profile.linkedMemberships} />}

            <GenericEditModal
                isOpen={isEditOpen}
                onClose={() => setIsEditOpen(false)}
                title={editModalCopy[profile.role].title}
                description={editModalCopy[profile.role].description}
                fields={editFieldsForRole[profile.role]}
                initialValues={initialEditValues}
                isSaving={isSaving}
                onSave={(values) => void handleGenericSave(values)}
            />

            {profile.role === 'farmer' && businessCode && (
                <UploadLiveImageModal
                    isOpen={isUploadImageOpen}
                    onClose={() => setIsUploadImageOpen(false)}
                    businessCode={businessCode}
                    farmerId={profile.idLabel}
                    onSuccess={() => {
                        setIsUploadImageOpen(false);
                        toast.success('Image uploaded successfully');
                        void fetchProfile();
                    }}
                />
            )}
        </div>
    );
};

export default ProfilePage;