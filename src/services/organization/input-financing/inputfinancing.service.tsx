import { ActionResponse, AddSubscriberToInputPackagePayload, ApproveSubscriberForInputFinancingPayload, ChangeAdditionalCostPayload, ChangePackageInputPayload, CreatePackagePayload, CreatePackageResponse, DisburseInputForInputFinancingPayload, GetInputFinancingDashboardResponse, GetPackagesDetailsResponse, GetPackagesResponse, GetRepaymentLedgerResponse, GetRepaymentScheduleResponse, GetSubscribersForInputFinancingResponse, GetSubscriptionDetailForInputFinancingResponse, GetSubscriptionDocumentsResponse, InitiateCommitmentPaymentPayload, RecordRepaymentPayload, ReviewSubscriptionForInputFinancingResponse, UpdatePackageFinancialPayload, UpdatePackageInstallmentDueDatePayload } from './inputfinancing.service.types';

import { API } from '@/config';
import { ExportFormat, SubscriberType } from '@/utils/functions/Enums';

/** Shared query params for input-financing APIs that are scoped to an organization. */
export type InputFinancingScopedParams = {
    businessCode: string;
    organizationCode: string;
    activeRole?: string;
};

/**
 * Appends organizationCode to a query string builder when present.
 *
 * @param searchParams - URLSearchParams being built for the request
 * @param organizationCode - Active organization code
 */
const appendOrganizationCode = (
    searchParams: URLSearchParams,
    organizationCode: string,
): void => {
    if (organizationCode) {
        searchParams.set('organizationCode', organizationCode);
    }
};

// Endpoints for CONFIGURATION 
export const createInputPackage = async (params: { businessCode: string }, payload: CreatePackagePayload) => {
    const response = await API.post<CreatePackageResponse>(`/api/v2/input-financing/create-package?businessCode=${params.businessCode}`, {
        ...payload,
    });
    return response.data;
}

export const getInputPackages = async (params: {
    businessCode: string;
    pageNumber?: number;
    pageSize?: number;
}) => {
    const searchParams = new URLSearchParams({ businessCode: params.businessCode });
    if (params.pageNumber != null) {
        searchParams.set('pageNumber', String(params.pageNumber));
    }
    if (params.pageSize != null) {
        searchParams.set('pageSize', String(params.pageSize));
    }
    const response = await API.get<GetPackagesResponse>(
        `/api/v2/input-financing/packages?${searchParams.toString()}`,
    );
    return response.data;
}

export const getInputPackageById = async (params: { businessCode: string }, id: number) => {
    const response = await API.get<GetPackagesDetailsResponse>(`/api/v2/input-financing/package?businessCode=${params.businessCode}&id=${id}`);
    return response.data;
}

export const updateInputPackage = async (
    params: { businessCode: string },
    packageId: number,
    payload: CreatePackagePayload,
) => {
    const response = await API.patch<ActionResponse>(
        `/api/v2/input-financing/update-package?businessCode=${params.businessCode}&packageId=${packageId}`,
        payload,
    );
    return response.data;
}

/**
 * Patches package financial fields (e.g. commitment or repayment date ranges).
 *
 * @param params - Business scope
 * @param packageId - Package to update
 * @param payload - Partial financial fields
 * @returns API action response
 */
export const updateInputPackageFinancial = async (
    params: { businessCode: string },
    packageId: number,
    payload: UpdatePackageFinancialPayload,
) => {
    const response = await API.patch<ActionResponse>(
        `/api/v2/input-financing/update-package?businessCode=${params.businessCode}&packageId=${packageId}`,
        payload,
    );
    return response.data;
}

export const deactivateInputPackage = async (params: { businessCode: string }, packageId: number) => {
    const response = await API.delete<ActionResponse>(`/api/v2/input-financing/deactivate-package?businessCode=${params.businessCode}&packageId=${packageId}`);
    return response.data;
}

export const changeInputPackage = async (params: { businessCode: string }, packageId: number, inputId: number, payload: ChangePackageInputPayload) => {
    const response = await API.patch<ActionResponse>(`/api/v2/input-financing/change-package-input?businessCode=${params.businessCode}&packageId=${packageId}&inputId=${inputId}`, payload);
    return response.data;
}

export const addInputToPackage = async (params: { businessCode: string }, packageId: number, payload: ChangePackageInputPayload) => {
    const response = await API.post<ActionResponse>(`/api/v2/input-financing/add-package-input?businessCode=${params.businessCode}&packageId=${packageId}`, payload);
    return response.data;
}

export const addAdditionalCostToPackage = async (params: { businessCode: string }, packageId: number, payload: ChangeAdditionalCostPayload) => {
    const response = await API.post<ActionResponse>(`/api/v2/input-financing/package/add-additional-cost?businessCode=${params.businessCode}&packageId=${packageId}`, payload);
    return response.data;
}

export const updatePackageAdditionalCost = async (params: { businessCode: string }, packageId: number, additionalCostId: number, payload: ChangeAdditionalCostPayload) => {
    const response = await API.patch<ActionResponse>(`/api/v2/input-financing/package/update-additional-cost?businessCode=${params.businessCode}&packageId=${packageId}&additionalCostId=${additionalCostId}`, payload);
    return response.data;
}

/**
 * Updates the due date for a single repayment installment on a package.
 *
 * @param params - Business scope
 * @param packageId - Package id
 * @param installmentNumber - Installment index to update
 * @param payload - New due date (ISO datetime)
 * @returns API action response
 */
export const updatePackageInstallmentDueDate = async (
    params: { businessCode: string },
    packageId: number,
    installmentNumber: number,
    payload: UpdatePackageInstallmentDueDatePayload,
) => {
    const response = await API.patch<ActionResponse>(
        `/api/v2/input-financing/package/update-repayment-installment?businessCode=${params.businessCode}&packageId=${packageId}&installmentNumber=${installmentNumber}`,
        payload,
    );
    return response.data;
};
export const removeInputFromPackage = async (params: { businessCode: string }, packageId: number, inputId: number) => {
    const response = await API.delete<ActionResponse>(`/api/v2/input-financing/remove-package-input?businessCode=${params.businessCode}&packageId=${packageId}&inputId=${inputId}`);
    return response.data;
}

// Endpoints for Subscirbers
export const addSubscriberToInputFinancing = async (params: InputFinancingScopedParams, packageId: number, payload: AddSubscriberToInputPackagePayload) => {
    const searchParams = new URLSearchParams({
        businessCode: params.businessCode,
        packageId: String(packageId),
    });
    appendOrganizationCode(searchParams, params.organizationCode);
    const response = await API.post<ActionResponse>(`/api/v2/input-financing/add-subscriber?${searchParams.toString()}`, payload);
    return response.data;
}

export const getSubscribersForInputFinancing = async (params: InputFinancingScopedParams & { viewType: SubscriberType, pageNumber?: number, pageSize?: number, activeRole?: string }) => {
    const searchParams = new URLSearchParams({
        businessCode: params.businessCode,
        viewType: String(params.viewType),
    });
    appendOrganizationCode(searchParams, params.organizationCode);
    if (params.pageNumber != null) {
        searchParams.set('pageNumber', String(params.pageNumber));
    }
    if (params.pageSize != null) {
        searchParams.set('pageSize', String(params.pageSize));
    }
    if (params.activeRole != null) {
        searchParams.set('currentLoggedInUserRole', String(params.activeRole));
    }
    const response = await API.get<GetSubscribersForInputFinancingResponse>(`/api/v2/input-financing/get-subscribers?${searchParams.toString()}`);
    return response.data;
}
export const getSubscriptionDetailForInputFinancing = async (params: InputFinancingScopedParams, subscriptionId: number, viewType: SubscriberType) => {
    const searchParams = new URLSearchParams({
        businessCode: params.businessCode,
        subscriptionId: String(subscriptionId),
        viewType: String(viewType),
        currentLoggedInUserRole: params.activeRole ?? '',
    });
    appendOrganizationCode(searchParams, params.organizationCode);
    const response = await API.get<GetSubscriptionDetailForInputFinancingResponse>(`/api/v2/input-financing/subscription-detail?${searchParams.toString()}`);
    return response.data;
}

export const reviewSubscriptionForInputFinancing = async (params: InputFinancingScopedParams, subscriptionId: number) => {
    const searchParams = new URLSearchParams({
        businessCode: params.businessCode,
        subscriptionId: String(subscriptionId),
    });
    appendOrganizationCode(searchParams, params.organizationCode);
    const response = await API.get<ReviewSubscriptionForInputFinancingResponse>(`/api/v2/input-financing/review-subscription?${searchParams.toString()}`);
    return response.data;
}

export const approveSubscriberForInputFinancing = async (params: InputFinancingScopedParams, subscriptionId: number, subscriberUserId: string, payload: ApproveSubscriberForInputFinancingPayload) => {
    const searchParams = new URLSearchParams({
        businessCode: params.businessCode,
        subscriptionId: String(subscriptionId),
        subscriberUserId,
    });
    appendOrganizationCode(searchParams, params.organizationCode);
    const response = await API.post<ActionResponse>(`/api/v2/input-financing/approve-subscriber?${searchParams.toString()}`, payload);
    return response.data;
}

export const exportSubscribersForInputFinancing = async (params: InputFinancingScopedParams, viewType: SubscriberType, format: ExportFormat) => {
    const searchParams = new URLSearchParams({
        businessCode: params.businessCode,
        viewType: String(viewType),
        format: String(format),
    });
    appendOrganizationCode(searchParams, params.organizationCode);
    const response = await API.get<Blob>(`/api/v2/input-financing/export-subscription?${searchParams.toString()}`, {
        responseType: 'blob',
    });
    return response;
}
export const sendCommitmentReminderForInputFinancing = async (params: InputFinancingScopedParams, subscriptionId: number) => {
    const searchParams = new URLSearchParams({
        businessCode: params.businessCode,
        subscriptionId: String(subscriptionId),
    });
    appendOrganizationCode(searchParams, params.organizationCode);
    const response = await API.post<ActionResponse>(`/api/v2/input-financing/subscription/commitment-reminder?${searchParams.toString()}`);
    return response.data;
}

export const downloadCommitmentLetterForInputFinancing = async (params: InputFinancingScopedParams, subscriptionId: number) => {
    const searchParams = new URLSearchParams({
        businessCode: params.businessCode,
        subscriptionId: String(subscriptionId),
    });
    appendOrganizationCode(searchParams, params.organizationCode);
    const response = await API.get<Blob>(`/api/v2/input-financing/subscription/commitment-letter?${searchParams.toString()}`, {
        responseType: 'blob',
    });
    return response;
}

export const downloadCommissionLetterForInputFinancing = async (params: InputFinancingScopedParams, subscriptionId: number) => {
    const searchParams = new URLSearchParams({
        businessCode: params.businessCode,
        subscriptionId: String(subscriptionId),
    });
    appendOrganizationCode(searchParams, params.organizationCode);
    const response = await API.get<Blob>(`/api/v2/input-financing/subscription/commission-letter?${searchParams.toString()}`, {
        responseType: 'blob',
    });
    return response;
}

/**
 * Downloads the commitment payment receipt (payment invoice) for a subscription.
 *
 * @param params - Request params including businessCode and organizationCode.
 * @param subscriptionId - Target subscription id.
 * @returns Full axios blob response for client-side download.
 */
export const downloadCommitmentPaymentReceiptForInputFinancing = async (
    params: InputFinancingScopedParams,
    subscriptionId: number,
) => {
    const searchParams = new URLSearchParams({
        businessCode: params.businessCode,
        subscriptionId: String(subscriptionId),
    });
    appendOrganizationCode(searchParams, params.organizationCode);
    const response = await API.get<Blob>(
        `/api/v2/input-financing/subscription/commitment/payment-receipt?${searchParams.toString()}`,
        {
            responseType: 'blob',
        },
    );
    return response;
};

/**
 * Fetches uploaded subscription documents for pending/paid commitment views.
 *
 * @param params - Request params including businessCode and organizationCode.
 * @param subscriptionId - Target subscription id.
 * @returns Document metadata list.
 */
export const getSubscriptionDocumentsForInputFinancing = async (
    params: InputFinancingScopedParams,
    subscriptionId: number,
) => {
    const searchParams = new URLSearchParams({
        businessCode: params.businessCode,
        subscriptionId: String(subscriptionId),
    });
    appendOrganizationCode(searchParams, params.organizationCode);
    const response = await API.get<GetSubscriptionDocumentsResponse>(
        `/api/v2/input-financing/subscription/documents?${searchParams.toString()}`,
    );
    return response.data;
};

/**
 * Uploads a commitment/commission letter form for a subscription.
 * Sends multipart form-data with the selected file under the `file` field.
 *
 * @param params - Request params including businessCode and organizationCode.
 * @param subscriptionId - Target subscription id.
 * @param file - Commitment form file to upload.
 * @returns Action response indicating success or failure.
 */
export const uploadCommitmentFormForInputFinancing = async (
    params: InputFinancingScopedParams,
    subscriptionId: number,
    file: File,
): Promise<ActionResponse> => {
    const formData = new FormData();
    formData.append('file', file);

    const searchParams = new URLSearchParams({
        businessCode: params.businessCode,
        subscriptionId: String(subscriptionId),
    });
    appendOrganizationCode(searchParams, params.organizationCode);

    const response = await API.post<ActionResponse>(
        `/api/v2/input-financing/subscription/upload-commitment-form?${searchParams.toString()}`,
        formData,
        {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
        },
    );
    return response.data;
};

export const getInputFinancingDashboard = async (params: InputFinancingScopedParams) => {
    const searchParams = new URLSearchParams({ businessCode: params.businessCode });
    appendOrganizationCode(searchParams, params.organizationCode);
    const response = await API.get<GetInputFinancingDashboardResponse>(`/api/v2/input-financing/dashboard?${searchParams.toString()}`);
    return response.data;
}

export const initiateCommitmentPaymentForInputFinancing = async (params: InputFinancingScopedParams, subscriptionId: number, subscriberUserId: string, payload: InitiateCommitmentPaymentPayload) => {
    const env = import.meta.env.VITE_DEMO as string;
    const searchParams = new URLSearchParams({
        businessCode: params.businessCode,
        env,
        subscriptionId: String(subscriptionId),
        subscriberUserId,
    });
    appendOrganizationCode(searchParams, params.organizationCode);
    const response = await API.post<ActionResponse>(`/api/v2/input-financing/subscription/commitment/initiate-payment?${searchParams.toString()}`, payload);
    return response.data;
}

/**
 * Confirms input release for a pending-commitment subscription (organization POV).
 * Allocates inputs to the subscriber and activates repayment tracking.
 *
 * @param params - Request params including businessCode and organizationCode.
 * @param subscriptionId - Target subscription id.
 * @param subscriberUserId - Subscriber user identifier.
 * @returns Action response from the release-input endpoint.
 */
export const releaseInputForInputFinancing = async (
    params: InputFinancingScopedParams,
    subscriptionId: number,
    subscriberUserId: string,
): Promise<ActionResponse> => {
    const searchParams = new URLSearchParams({
        businessCode: params.businessCode,
        subscriptionId: String(subscriptionId),
        subscriberUserId,
    });
    appendOrganizationCode(searchParams, params.organizationCode);
    const response = await API.post<ActionResponse>(
        `/api/v2/input-financing/release-input?${searchParams.toString()}`,
    );
    return response.data;
};

/**
 * Submits an agent request for the organization to release inputs
 * after commitment is fully paid.
 *
 * @param params - Request params including businessCode and organizationCode.
 * @param subscriptionId - Target subscription id.
 * @param subscriberUserId - Subscriber user identifier.
 * @returns Action response from the request-release-input endpoint.
 */
export const requestReleaseInputForInputFinancing = async (
    params: InputFinancingScopedParams,
    subscriptionId: number,
    subscriberUserId: string,
): Promise<ActionResponse> => {
    const searchParams = new URLSearchParams({
        businessCode: params.businessCode,
        subscriptionId: String(subscriptionId),
        subscriberUserId,
    });
    appendOrganizationCode(searchParams, params.organizationCode);
    const response = await API.put<ActionResponse>(
        `/api/v2/input-financing/request-release-input?${searchParams.toString()}`,
    );
    return response.data;
};

/**
 * Approves a pending input release request (organization POV).
 * Temporary stub — update path when backend finalizes the endpoint.
 *
 * @param params - Request params including businessCode and organizationCode.
 * @param subscriptionId - Target subscription id.
 * @param subscriberUserId - Subscriber user identifier.
 * @returns Action response from the approve-release-input endpoint.
 */
export const approveInputReleaseRequestForInputFinancing = async (
    params: InputFinancingScopedParams,
    subscriptionId: number,
    subscriberUserId: string,
): Promise<ActionResponse> => {
    const searchParams = new URLSearchParams({
        businessCode: params.businessCode,
        subscriptionId: String(subscriptionId),
        subscriberUserId,
    });
    appendOrganizationCode(searchParams, params.organizationCode);
    const response = await API.post<ActionResponse>(
        `/api/v2/input-financing/approve-release-input?${searchParams.toString()}`,
    );
    return response.data;
};

/**
 * Declines a pending input release request (organization POV).
 * Temporary stub — update path when backend finalizes the endpoint.
 *
 * @param params - Request params including businessCode and organizationCode.
 * @param subscriptionId - Target subscription id.
 * @param subscriberUserId - Subscriber user identifier.
 * @returns Action response from the decline-release-input endpoint.
 */
export const declineInputReleaseRequestForInputFinancing = async (
    params: InputFinancingScopedParams,
    subscriptionId: number,
    subscriberUserId: string,
): Promise<ActionResponse> => {
    const searchParams = new URLSearchParams({
        businessCode: params.businessCode,
        subscriptionId: String(subscriptionId),
        subscriberUserId,
    });
    appendOrganizationCode(searchParams, params.organizationCode);
    const response = await API.post<ActionResponse>(
        `/api/v2/input-financing/decline-release-input?${searchParams.toString()}`,
    );
    return response.data;
};

/**
 * Releases input package to a subscriber after commitment is confirmed.
 * Sends multipart form-data with warehouse, NIN, face image, and geo coordinates.
 */
export const disburseInputForInputFinancing = async (
    params: InputFinancingScopedParams,
    subscriptionId: number,
    subscriberUserId: string,
    payload: DisburseInputForInputFinancingPayload,
): Promise<ActionResponse> => {
    const formData = new FormData();
    formData.append('warehouseId', String(payload.warehouseId));
    formData.append('nin', payload.nin);
    formData.append('userImage', payload.userImage);
    formData.append('latitude', String(payload.latitude));
    formData.append('longitude', String(payload.longitude));

    const searchParams = new URLSearchParams({
        businessCode: params.businessCode,
        subscriptionId: String(subscriptionId),
        subscriberUserId,
    });
    appendOrganizationCode(searchParams, params.organizationCode);

    const response = await API.post<ActionResponse>(
        `/api/v2/input-financing/disburse-input?${searchParams.toString()}`,
        formData,
        {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
        },
    );
    return response.data;
}

// Endpoints for Repayments

/**
 * Fetches the repayment ledger for a subscription.
 *
 * @param params - businessCode, organizationCode, plus optional pagination.
 * @param subscriptionId - Target subscription id.
 * @returns Paginated ledger entries.
 */
export const getRepaymentLedgerForInputFinancing = async (
    params: InputFinancingScopedParams & { pageNumber?: number; pageSize?: number },
    subscriptionId: number,
) => {
    const searchParams = new URLSearchParams({
        businessCode: params.businessCode,
        subscriptionId: String(subscriptionId),
    });
    appendOrganizationCode(searchParams, params.organizationCode);
    if (params.pageNumber != null) {
        searchParams.set('pageNumber', String(params.pageNumber));
    }
    if (params.pageSize != null) {
        searchParams.set('pageSize', String(params.pageSize));
    }
    const response = await API.get<GetRepaymentLedgerResponse>(
        `/api/v2/input-financing/subscription/repayment-ledger?${searchParams.toString()}`,
    );
    return response.data;
};

/**
 * Fetches the repayment schedule for a subscription.
 *
 * @param params - Request params including businessCode and organizationCode.
 * @param subscriptionId - Target subscription id.
 * @returns Paginated installment schedule rows.
 */
export const getRepaymentScheduleForInputFinancing = async (
    params: InputFinancingScopedParams,
    subscriptionId: number,
) => {
    const searchParams = new URLSearchParams({
        businessCode: params.businessCode,
        subscriptionId: String(subscriptionId),
    });
    appendOrganizationCode(searchParams, params.organizationCode);
    const response = await API.get<GetRepaymentScheduleResponse>(
        `/api/v2/input-financing/subscription/repayment-schedule?${searchParams.toString()}`,
    );
    return response.data;
};

/**
 * Sends a repayment reminder for a subscription.
 *
 * @param params - Request params including businessCode and organizationCode.
 * @param subscriptionId - Target subscription id.
 * @returns Action response indicating success or failure.
 */
export const sendRepaymentReminderForInputFinancing = async (
    params: InputFinancingScopedParams,
    subscriptionId: number,
) => {
    const searchParams = new URLSearchParams({
        businessCode: params.businessCode,
        subscriptionId: String(subscriptionId),
    });
    appendOrganizationCode(searchParams, params.organizationCode);
    const response = await API.post<ActionResponse>(
        `/api/v2/input-financing/subscription/repayment-reminder?${searchParams.toString()}`,
    );
    return response.data;
};

/**
 * Records a repayment against a subscription.
 *
 * @param params - Request params including businessCode and organizationCode.
 * @param subscriptionId - Target subscription id.
 * @param subscriberUserId - Subscriber user id.
 * @param payload - Amount, payment channel, and wallet provider.
 * @returns Action response indicating success or failure.
 */
export const recordRepaymentForInputFinancing = async (
    params: InputFinancingScopedParams,
    subscriptionId: number,
    subscriberUserId: string,
    payload: RecordRepaymentPayload,
) => {
    const env = import.meta.env.VITE_DEMO as string;
    const searchParams = new URLSearchParams({
        businessCode: params.businessCode,
        env,
        subscriberUserId,
        subscriptionId: String(subscriptionId),
    });
    appendOrganizationCode(searchParams, params.organizationCode);
    const response = await API.post<ActionResponse>(
        `/api/v2/input-financing/subscription/record-repayment?${searchParams.toString()}`,
        payload,
    );
    return response.data;
};


// Endpoints for Products    