import { ActionResponse, AddSubscriberToInputPackagePayload, ApproveSubscriberForInputFinancingPayload, ChangePackageInputPayload, CreatePackagePayload, CreatePackageResponse, GetInputFinancingDashboardResponse, GetPackagesDetailsResponse, GetPackagesResponse, GetSubscribersForInputFinancingResponse, GetSubscriptionDetailForInputFinancingResponse, InitiateCommitmentPaymentPayload, ReviewSubscriptionForInputFinancingResponse } from './inputfinancing.service.types';

import { API } from '@/config';
import { ExportFormat, SubscriberType } from '@/utils/functions/Enums';

// Endpoints for CONFIGURATION 
export const createInputPackage = async (params: { businessCode: string }, payload: CreatePackagePayload) => {
    const response = await API.post<CreatePackageResponse>(`/api/v2/input-financing/create-package?businessCode=${params.businessCode}  `, {
        ...payload,
    });
    return response.data;
}

export const getInputPackages = async (params: { businessCode: string }) => {
    const response = await API.get<GetPackagesResponse>(`/api/v2/input-financing/packages?businessCode=${params.businessCode}`, {
    });
    return response.data;
}

export const getInputPackageById = async (params: { businessCode: string }, id: number) => {
    const response = await API.get<GetPackagesDetailsResponse>(`/api/v2/input-financing/package?businessCode=${params.businessCode}&id=${id}`);
    return response.data;
}

export const updateInputPackage = async (params: { businessCode: string }, id: number, payload: CreatePackagePayload) => {
    const response = await API.patch<ActionResponse>(`/api/v2/input-financing/update-package?businessCode=${params.businessCode}&id=${id}`, payload);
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

export const removeInputFromPackage = async (params: { businessCode: string }, packageId: number, inputId: number) => {
    const response = await API.delete<ActionResponse>(`/api/v2/input-financing/remove-package-input?businessCode=${params.businessCode}&packageId=${packageId}&inputId=${inputId}`);
    return response.data;
}

// Endpoints for Subscirbers
export const addSubscriberToInputFinancing = async (params: { businessCode: string }, packageId: number, payload: AddSubscriberToInputPackagePayload) => {
    const response = await API.post<ActionResponse>(`/api/v2/input-financing/add-subscriber?businessCode=${params.businessCode}&packageId=${packageId}`, payload);
    return response.data;
}

export const getSubscribersForInputFinancing = async (params: { businessCode: string, viewType: SubscriberType }) => {
    const response = await API.get<GetSubscribersForInputFinancingResponse>(`/api/v2/input-financing/get-subscribers?businessCode=${params.businessCode}&viewType=${params.viewType}`);
    return response.data;
}
export const getSubscriptionDetailForInputFinancing = async (params: { businessCode: string }, subscriptionId: number, viewType: SubscriberType) => {
    const response = await API.get<GetSubscriptionDetailForInputFinancingResponse>(`/api/v2/input-financing/subscription-detail?businessCode=${params.businessCode}&subscriptionId=${subscriptionId}&viewType=${viewType}`);
    return response.data;
}

export const reviewSubscriptionForInputFinancing = async (params: { businessCode: string }, subscriptionId: number) => {
    const response = await API.get<ReviewSubscriptionForInputFinancingResponse>(`/api/v2/input-financing/review-subscription?businessCode=${params.businessCode}&subscriptionId=${subscriptionId}`);
    return response.data;
}

export const approveSubscriberForInputFinancing = async (params: { businessCode: string }, subscriptionId: number, subscriberUserId: string, payload: ApproveSubscriberForInputFinancingPayload) => {
    const response = await API.post<ActionResponse>(`/api/v2/input-financing/approve-subscriber?businessCode=${params.businessCode}&subscriptionId=${subscriptionId}&subscriberUserId=${subscriberUserId}`, payload);
    return response.data;
}

export const exportSubscribersForInputFinancing = async (params: { businessCode: string }, viewType: SubscriberType, format: ExportFormat) => {
    const response = await API.get<Blob>(`/api/v2/input-financing/export-subscription?businessCode=${params.businessCode}&viewType=${viewType}&format=${format}`, {
        responseType: 'blob',
    });
    return response;
}
export const sendCommitmentReminderForInputFinancing = async (params: { businessCode: string }, subscriptionId: number) => {
    const response = await API.post<ActionResponse>(`/api/v2/input-financing/subscription/commitment-reminder?businessCode=${params.businessCode}&subscriptionId=${subscriptionId}`);
    return response.data;
}

export const downloadCommitmentLetterForInputFinancing = async (params: { businessCode: string }, subscriptionId: number) => {
    const response = await API.get<Blob>(`/api/v2/input-financing/subscription/commitment-letter?businessCode=${params.businessCode}&subscriptionId=${subscriptionId}`, {
        responseType: 'blob',
    });
    return response;
}

export const downloadCommissionLetterForInputFinancing = async (params: { businessCode: string }, subscriptionId: number) => {
    const response = await API.get<Blob>(`/api/v2/input-financing/subscription/commission-letter?businessCode=${params.businessCode}&subscriptionId=${subscriptionId}`, {
        responseType: 'blob',
    });
    return response;
}

export const getInputFinancingDashboard = async (params: { businessCode: string }) => {
    const response = await API.get<GetInputFinancingDashboardResponse>(`/api/v2/input-financing/dashboard?businessCode=${params.businessCode}`);
    return response.data;
}

export const initiateCommitmentPaymentForInputFinancing = async (params: { businessCode: string }, subscriptionId: number, subscriberUserId: string, payload: InitiateCommitmentPaymentPayload) => {
    const env = import.meta.env.VITE_DEMO as string;
    const response = await API.post<ActionResponse>(`/api/v2/input-financing/subscription/commitment/initiate-payment?businessCode=${params.businessCode}&env=${env}&subscriptionId=${subscriptionId}&subscriberUserId=${subscriberUserId}`, payload);
    return response.data;
}


// Endpoints for Products   