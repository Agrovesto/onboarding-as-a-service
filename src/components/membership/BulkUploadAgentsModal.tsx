import { Dialog, Transition } from '@headlessui/react';
import { X, Download } from 'lucide-react';
import { useState, Fragment, useRef } from 'react';
import toast from 'react-hot-toast';

import Membership_Bulk_Upload_Template from '@/assets/bulk-upload-template/Dummy_Bulk_Upload.xlsx';
import Farmer_Bulk_Upload_Template from '@/assets/bulk-upload-template/Farmer_upload_template.xlsx';
import { Bulk_Upload_Icon, Upload_document_icon } from '@/assets/images';
import { bulkUploadFarmers } from '@/services/agent';
import { bulkOnboardMembership } from '@/services/membership';
import { createOrganizationFarmerBulkUpload, createOrganizationMembershipBulkUpload } from '@/services/organization';
import { UserType } from '@/utils/functions/Enums';
import { getApiErrorMessage } from '@/utils/getApiErrorMessage';
import {
    getOrganizationBulkUploadOutcome,
    resolveOrganizationFarmerBulkUploadData,
    resolveOrganizationMembershipBulkUploadData,
    toFarmerBulkUploadUiResult,
    toMembershipBulkUploadUiResult,
    type OrganizationBulkUploadUiResult,
} from '@/utils/membershipBulkUploadErrors';

interface BulkUploadAgentsModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess?: () => void;
    businessCode: string;
    /** Agent context: IDs to assign farmers to. Ignored when useMembershipEndpoint is true. */
    membershipIds?: string[];
    /** When true, use membership POV endpoint (backend infers membership from auth). No cooperativeIds sent. */
    useMembershipEndpoint?: boolean;
    /** When true, use organization farmer bulk onboard endpoint. */
    useOrganizationEndpoint?: boolean;
    /** When true, use organization membership bulk upload endpoint. */
    useOrganizationMembershipEndpoint?: boolean;
    /** When true, use organization agent bulk upload mode. */
    useOrganizationAgentEndpoint?: boolean;
    /** Optional spreadsheet template used for the download action. Defaults to farmer or membership template by upload mode. */
    templateFile?: string;
    /** Download filename for the spreadsheet template. */
    templateDownloadName?: string;
}

const DEFAULT_FARMER_TEMPLATE = String(Farmer_Bulk_Upload_Template);
const DEFAULT_MEMBERSHIP_TEMPLATE = String(Membership_Bulk_Upload_Template);
const DEFAULT_FARMER_TEMPLATE_NAME = 'farmer-bulk-upload-template.xlsx';
const DEFAULT_MEMBERSHIP_TEMPLATE_NAME = 'membership-bulk-upload-template.xlsx';
const DEFAULT_AGENT_TEMPLATE_NAME = 'agent-bulk-upload-template.xlsx';

const BulkUploadAgentsModal = ({
    isOpen,
    onClose,
    onSuccess,
    businessCode,
    membershipIds = [],
    useMembershipEndpoint = false,
    useOrganizationEndpoint = false,
    useOrganizationMembershipEndpoint = false,
    useOrganizationAgentEndpoint = false,
    templateFile,
    templateDownloadName,
}: BulkUploadAgentsModalProps) => {
    const isMembershipUpload = useOrganizationMembershipEndpoint;
    const isAgentUpload = useOrganizationAgentEndpoint;

    const resolvedTemplateFile = isMembershipUpload
        ? (templateFile ?? DEFAULT_MEMBERSHIP_TEMPLATE)
        : isAgentUpload
            ? templateFile
            : (templateFile ?? DEFAULT_FARMER_TEMPLATE);

    const resolvedTemplateDownloadName = isMembershipUpload
        ? (templateDownloadName ?? DEFAULT_MEMBERSHIP_TEMPLATE_NAME)
        : isAgentUpload
            ? (templateDownloadName ?? DEFAULT_AGENT_TEMPLATE_NAME)
            : (templateDownloadName ?? DEFAULT_FARMER_TEMPLATE_NAME);

    const modalTitle = isMembershipUpload
        ? 'Bulk Upload Memberships'
        : isAgentUpload
            ? 'Bulk Upload Agents'
            : 'Bulk Upload Farmers';

    const modalDescription = isMembershipUpload
        ? 'Upload multiple memberships at once using a spreadsheet template.'
        : isAgentUpload
            ? 'Upload multiple agents at once using a spreadsheet template.'
            : 'Upload multiple farmers at once using a spreadsheet template.';

    const submitLabel = isMembershipUpload
        ? 'Upload Memberships'
        : isAgentUpload
            ? 'Upload Agents'
            : 'Upload Farmers';

    const entityLabel = isMembershipUpload
        ? 'memberships'
        : isAgentUpload
            ? 'agents'
            : 'farmers';

    const [file, setFile] = useState<File | null>(null);
    const [isUploading, setIsUploading] = useState(false);
    const [uploadResult, setUploadResult] = useState<OrganizationBulkUploadUiResult | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [isDownloadingTemplate, setIsDownloadingTemplate] = useState(false);

    const clearUploadResult = (): void => {
        setUploadResult(null);
    };

    const applyOrganizationBulkUploadUiResult = (
        uiResult: OrganizationBulkUploadUiResult,
        entityPlural: string,
    ): boolean => {
        const outcome = getOrganizationBulkUploadOutcome(uiResult);
        const shouldKeepModalOpen =
        outcome === 'failed' ||
        outcome === 'partial' ||
        outcome === 'already_existed' ||
        uiResult.alreadyExistedCount > 0 ||
        uiResult.errorMessages.length > 0;

        setUploadResult(shouldKeepModalOpen ? uiResult : null);

        if (outcome === 'failed') {
            toast.error(
                uiResult.errorMessages[0] ??
                `Upload failed. ${uiResult.failureCount} error(s) across ${uiResult.totalRows} row(s).`,
            );
            if (uiResult.successCount > 0 || uiResult.errorMessages.length > 0) {
                onSuccess?.();
            }
            return true;
        }

        if (outcome === 'already_existed') {
            toast(
                `${uiResult.alreadyExistedCount} of ${uiResult.totalRows} ${entityPlural} already existed. No new ${entityPlural} were added.`,
            );
            onSuccess?.();
            return true;
        }

        if (outcome === 'partial') {
            const alreadyNote =
                uiResult.alreadyExistedCount > 0
                ? ` ${uiResult.alreadyExistedCount} already existed.`
                : '';
            toast.success(
                `${uiResult.successCount} ${entityPlural} uploaded. ${uiResult.failureCount} failed.${alreadyNote}`,
            );
            onSuccess?.();
            return true;
        }

        const alreadyNote =
            uiResult.alreadyExistedCount > 0
                ? ` ${uiResult.alreadyExistedCount} already existed.`
                : '';
        toast.success(
            `${uiResult.successCount} ${entityPlural} uploaded successfully.${alreadyNote}`,
        );
        onSuccess?.();

        if (shouldKeepModalOpen) {
            return true;
        }

        onClose();
        setFile(null);
        clearUploadResult();
        return true;
    };

    const handleOrganizationMembershipBulkUploadResponse = (
        response: unknown,
    ): boolean => {
        const bulkResult = resolveOrganizationMembershipBulkUploadData(response);
        if (bulkResult == null) {
            return false;
        }

        return applyOrganizationBulkUploadUiResult(
            toMembershipBulkUploadUiResult(bulkResult),
            'memberships',
        );
    };

    const handleOrganizationFarmerBulkUploadResponse = (
        response: unknown,
    ): boolean => {
        const bulkResult = resolveOrganizationFarmerBulkUploadData(response);
        if (bulkResult == null) {
            return false;
        }

        return applyOrganizationBulkUploadUiResult(
            toFarmerBulkUploadUiResult(bulkResult),
            'farmers',
        );
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const selectedFile = e.target.files?.[0];
        if (selectedFile) {
            const validTypes = [
                'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                'application/vnd.ms-excel',
                'text/csv',
            ];
            if (!validTypes.includes(selectedFile.type)) {
                toast.error('Please upload a valid Excel or CSV file');
                return;
            }
            if (selectedFile.size > 2 * 1024 * 1024) {
                toast.error('File size must be less than 2MB');
                return;
            }
            setFile(selectedFile);
            clearUploadResult();
        }
    };

    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.dataTransfer.files.length === 0) return;
        const droppedFile = e.dataTransfer.files[0];
        const validTypes = [
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'application/vnd.ms-excel',
            'text/csv',
        ];
        if (!validTypes.includes(droppedFile.type)) {
            toast.error('Please upload a valid Excel or CSV file');
            return;
        }
        if (droppedFile.size > 2 * 1024 * 1024) {
            toast.error('File size must be less than 2MB');
            return;
        }
        setFile(droppedFile);
        clearUploadResult();
    };

    const handleDownloadTemplate = () => {
        // TODO: Connect Agent Template File when available on the backend
        if (isAgentUpload && !resolvedTemplateFile) {
            toast.error('Agent upload template is not available yet.');
            return;
        }

        if (!resolvedTemplateFile) {
            toast.error('Upload template is not available yet.');
            return;
        }

        setIsDownloadingTemplate(true);
        try {
            const link = document.createElement('a');
            link.href = resolvedTemplateFile;
            link.download = resolvedTemplateDownloadName;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        } catch (error: unknown) {
            console.error('Error downloading template:', error);
            toast.error('Unable to download template');
        } finally {
            setIsDownloadingTemplate(false);
        }
    };

    const handleUpload = async () => {
        if (!file) {
        toast.error('Please select a file to upload');
        return;
        }

        if (!businessCode) {
        toast.error('Business code is required');
        return;
        }

        // TODO: Replace with Agent bulk upload API endpoint call when ready
        if (useOrganizationAgentEndpoint) {
        toast.error('Agent bulk upload service is not available yet.');
        return;
        }

        if (
        !useMembershipEndpoint &&
        !useOrganizationEndpoint &&
        !useOrganizationMembershipEndpoint
        ) {
        const cooperativeIds = membershipIds.filter(Boolean);
        if (cooperativeIds.length === 0) {
            toast.error('Valid membership IDs are required');
            return;
        }
        }

        setIsUploading(true);
        try {
        const formData = new FormData();
        formData.append('file', file);

        if (useMembershipEndpoint) {
            const response = await bulkOnboardMembership(
            { businessCode, userType: UserType.FARMER },
            formData,
            );

            if (handleOrganizationFarmerBulkUploadResponse(response)) {
            return;
            }

            toast.success(`Farmers uploaded successfully`);
        } else if (useOrganizationMembershipEndpoint) {
            const response = await createOrganizationMembershipBulkUpload(
            { businessCode, userType: UserType.MEMBERSHIP },
            formData,
            );

            if (handleOrganizationMembershipBulkUploadResponse(response)) {
            return;
            }

            if (!response.succeeded) {
            toast.error(response.message || `Failed to upload ${entityLabel}`);
            return;
            }

            toast.success(response.message || 'Memberships uploaded successfully');
        } else if (useOrganizationEndpoint) {
            const response = await createOrganizationFarmerBulkUpload(
            { businessCode, userType: UserType.FARMER },
            formData,
            );

            if (handleOrganizationFarmerBulkUploadResponse(response)) {
            return;
            }

            if (!response.succeeded) {
            toast.error(response.message || 'Failed to upload farmers');
            return;
            }

            toast.success(response.message || 'Farmers uploaded successfully');
        } else {
            const cooperativeIds = membershipIds.filter(Boolean);
            const response = await bulkUploadFarmers(
            { businessCode, userType: UserType.FARMER, cooperativeIds },
            formData,
            );

            if (handleOrganizationFarmerBulkUploadResponse(response)) {
            return;
            }
            if (handleOrganizationFarmerBulkUploadResponse(response.data)) {
            return;
            }

            if (response.succeeded === false) {
            toast.error(response.message || 'Failed to upload farmers');
            return;
            }

            toast.success(response.message || 'Farmers uploaded successfully');
        }
        onSuccess?.();
        onClose();
        setFile(null);
        } catch (error: unknown) {
        console.error(`Error uploading ${entityLabel}:`, error);

        const axiosData = (error as { response?: { data?: unknown } }).response?.data;

        if (useMembershipEndpoint) {
            if (handleOrganizationFarmerBulkUploadResponse(axiosData)) {
            return;
            }
        }

        if (
            !useMembershipEndpoint &&
            !useOrganizationEndpoint &&
            !useOrganizationMembershipEndpoint
        ) {
            if (handleOrganizationFarmerBulkUploadResponse(axiosData)) {
            return;
            }
        }

        if (useOrganizationMembershipEndpoint) {
            if (handleOrganizationMembershipBulkUploadResponse(axiosData)) {
            return;
            }
        }

        if (useOrganizationEndpoint) {
            if (handleOrganizationFarmerBulkUploadResponse(axiosData)) {
            return;
            }
        }

        toast.error(getApiErrorMessage(error, `Failed to upload ${entityLabel}`));
        } finally {
        setIsUploading(false);
        }
    };

    const handleClose = () => {
        setFile(null);
        clearUploadResult();
        onClose();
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
                    {/* Header */}
                    <div className="relative px-6 pt-6 pb-4">
                    <button
                        onClick={handleClose}
                        className="absolute top-4 right-4 text-[#686868] hover:text-[#1e1e1e] transition-colors"
                    >
                        <X className="w-5 h-5" />
                    </button>

                    <div className="flex items-center justify-center mb-4">
                        <img src={Bulk_Upload_Icon} alt="bulk upload" className="w-16 h-16" />
                    </div>

                    <Dialog.Title className="text-[#1e1e1e] text-[20px] font-bold text-center mb-2">
                        {modalTitle}
                    </Dialog.Title>
                    <p className="text-[#1E1E1E] text-[13px] text-center">
                        {modalDescription}
                    </p>
                    </div>

                    {/* Content */}
                    <div className="px-6 pb-6 space-y-4 border-t border-[#e4e4e6] bg-[#FCFCFC]">
                    <div className="flex items-center justify-between py-4 rounded-[12px]">
                        <span className="text-[#686868] text-[14px] font-medium">Get the upload template</span>
                        <button
                        onClick={handleDownloadTemplate}
                        className="flex items-center gap-2 px-4 py-2 bg-white border border-[#e4e4e6] rounded-[16px] text-[#686868] text-[13px] font-medium hover:bg-[#f1f1f3] transition-colors"
                        >
                        {isDownloadingTemplate ? (
                            <span className="text-[13px] font-medium">Downloading template...</span>
                        ) : (
                            <>
                            <span className="text-[13px] font-medium">Download template</span>{' '}
                            <Download className="w-4 h-4" />
                            </>
                        )}
                        </button>
                    </div>

                    {/* File Upload Area */}
                    <div>
                        <span className="block text-[#686868] text-[13px] font-medium mb-2">Upload file</span>
                        <div
                        onDragOver={handleDragOver}
                        onDrop={handleDrop}
                        className="border-2 border-dashed border-[#e4e4e6] rounded-[12px] p-8 text-center cursor-pointer hover:border-[#059669] transition-colors"
                        onClick={() => fileInputRef.current?.click()}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            fileInputRef.current?.click();
                            }
                        }}
                        role="button"
                        tabIndex={0}
                        aria-label="Upload file"
                        >
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept=".xlsx,.xls,.csv"
                            onChange={handleFileChange}
                            className="hidden"
                        />
                        {file ? (
                            <div className="space-y-2">
                            <img src={Upload_document_icon} alt="upload document" className="w-8 h-8 mx-auto" />
                            <p className="text-[#059669] text-[14px] font-medium">{file.name}</p>
                            <p className="text-[#686868] text-[12px]">
                                {(file.size / 1024).toFixed(2)} KB
                            </p>
                            </div>
                        ) : (
                            <div className="space-y-2">
                            <img src={Upload_document_icon} alt="upload document" className="w-8 h-8 mx-auto" />
                            <p className="text-[#059669] text-[14px] font-medium">Upload Document</p>
                            <p className="text-[#686868] text-[12px]">
                                {isAgentUpload ? 'Csv, Xls • up to 2mb' : 'xlsx, xls • up to 2mb'}
                            </p>
                            </div>
                        )}
                        </div>
                    </div>

                    {uploadResult ? (
                        <div
                        className={`rounded-[12px] border p-4 ${
                            uploadResult.errorMessages.length > 0 || uploadResult.failureCount > 0
                            ? 'border-[#fecaca] bg-[#fef2f2]'
                            : uploadResult.alreadyExistedCount > 0 && uploadResult.successCount === 0
                                ? 'border-[#fde68a] bg-[#fffbeb]'
                                : 'border-[#a7f3d0] bg-[#ecfdf5]'
                        }`}
                        >
                        <p
                            className={`mb-1 text-[13px] font-medium ${
                            uploadResult.errorMessages.length > 0 || uploadResult.failureCount > 0
                                ? 'text-[#991b1b]'
                                : uploadResult.alreadyExistedCount > 0 && uploadResult.successCount === 0
                                ? 'text-[#92400e]'
                                : 'text-[#065f46]'
                            }`}
                        >
                            {uploadResult.successCount} succeeded
                            {uploadResult.alreadyExistedCount > 0
                            ? `, ${uploadResult.alreadyExistedCount} already existed`
                            : ''}
                            {uploadResult.failureCount > 0
                            ? `, ${uploadResult.failureCount} failed`
                            : ''}{' '}
                            ({uploadResult.totalRows} rows processed)
                        </p>
                        {uploadResult.alreadyExistedCount > 0 && uploadResult.successCount === 0 ? (
                            <p className="text-[12px] leading-relaxed text-[#92400e]">
                            These {entityLabel} were already on this membership, so the list looks
                            unchanged. You can close this dialog when you are done.
                            </p>
                        ) : null}
                        {uploadResult.errorMessages.length > 0 ? (
                            <ul className="mt-2 max-h-40 space-y-1 overflow-y-auto">
                            {uploadResult.errorMessages.map((message) => (
                                <li key={message} className="text-[12px] leading-relaxed text-[#7f1d1d]">
                                {message}
                                </li>
                            ))}
                            </ul>
                        ) : null}
                        </div>
                    ) : null}
                    </div>

                    {/* Footer */}
                    <div className="px-6 py-4 border-t border-[#e4e4e6] flex items-center justify-between gap-4">
                    <button
                        type="button"
                        onClick={handleClose}
                        disabled={isUploading}
                        className="px-4 py-2 flex-1 border border-[#e4e4e6] rounded-[12px] text-[#686868] text-[14px] font-medium hover:bg-[#f1f1f3] transition-colors disabled:opacity-50"
                    >
                        {uploadResult ? 'Close' : 'Cancel'}
                    </button>
                    <button
                        type="button"
                        onClick={() => void handleUpload()}
                        disabled={isUploading || !file}
                        className="px-4 py-2 flex-1 bg-[#059669] rounded-[12px] text-white text-[14px] font-medium hover:bg-[#047857] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {isUploading ? 'Uploading...' : submitLabel}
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

export default BulkUploadAgentsModal;