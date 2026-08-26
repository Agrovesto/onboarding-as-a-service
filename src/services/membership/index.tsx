import { API } from '../../config';
import { ApiResponse } from '../admin/warehouses/types';
import { FarmListItem } from '../agent/type';

import {
    CreateMembershipAgentPayload,
    CreateMembershipAgentResponse,
    CreateMembershipFarmerPayload,
    MembershipAgentDetailsResponse,
    MembershipAgentFarmerListItem,
    MembershipAgentListItem,
    MembershipAssignAgentToFarmerResponse,
    MembershipBulkOnboardResponse,
    MembershipDashboardData,
    MembershipFarmerDetailsResponse,
    MembershipFarmerListItem,
} from './type';

// Membership POV: get all farmers
export const getMembershipFarmers = async (params: {
    businessCode: string;
    pageNumber?: number;
    pageSize?: number;
    search?: string;
}): Promise<ApiResponse<MembershipFarmerListItem[]> & { count?: number; totalPages?: number }> => {
    const searchParams = new URLSearchParams({ businessCode: params.businessCode });
    if (params.pageNumber != null) searchParams.set('pageNumber', String(params.pageNumber));
    if (params.pageSize != null) searchParams.set('pageSize', String(params.pageSize));
    if (params.search != null) searchParams.set('searchParam', String(params.search));
    const response = await API.get<
        ApiResponse<MembershipFarmerListItem[]> & {
            count?: number;
            pageSize?: number;
            pageNumber?: number;
            totalPages?: number;
        }
    >(`/api/v2/memberships/farmers?${searchParams.toString()}`);
    return response.data;
};

// Membership POV: get farmer details
export const getMembershipFarmerDetails = async (params: {
    userId: string;
}): Promise<MembershipFarmerDetailsResponse> => {
    const response = await API.get<ApiResponse<MembershipFarmerDetailsResponse>>(
        `/api/v2/memberships/farmer-details?userId=${params.userId}`
    );
    const data = (response.data as { data?: MembershipFarmerDetailsResponse }).data ?? response.data;
    return data as MembershipFarmerDetailsResponse;
};

// Membership POV: create farmer (single call; backend links to current membership)
export const createMembershipFarmer = async (
    params: { businessCode: string; userType: string },
    payload: CreateMembershipFarmerPayload
): Promise<ApiResponse<unknown>> => {
    const response = await API.post<ApiResponse<unknown>>(
        `/api/v2/memberships/create-farmer?businessCode=${params.businessCode}&userType=${params.userType}`,
        payload
    );
    return response.data;
};

// Membership POV: bulk onboard (file only; backend infers membership from auth)
export const bulkOnboardMembership = async (
    params: { businessCode: string; userType: string },
    formData: FormData
): Promise<MembershipBulkOnboardResponse> => {
    const response = await API.post<MembershipBulkOnboardResponse>(
        `/api/v2/memberships/bulk-onboard?userType=${params.userType}&businessCode=${params.businessCode}`,
        formData,
        { headers: { 'Content-Type': 'multipart/form-data' } }
    );
    return response.data;
};

// Membership POV: dashboard (membership user)
export const getMembershipDashboard = async (params: {
    businessCode: string;
    userId: string;
}): Promise<ApiResponse<MembershipDashboardData>> => {
    const response = await API.get<ApiResponse<MembershipDashboardData>>(
        `/api/v2/memberships/dashboard?businessCode=${params.businessCode}&userId=${params.userId}`
    );
    return response.data;
};

export const getAllFarmsByMembership = async (params: {
    businessCode: string;
    userId: string;
}): Promise<ApiResponse<FarmListItem[]>> => {
    const response = await API.get<ApiResponse<FarmListItem[]>>(
        `/api/v2/farms/by-membership?businessCode=${params.businessCode}&userId=${params.userId}`
    );
    return response.data;
};

export const createMembershipAgent = async (params: {
    businessCode: string;
    userType: string;
}, payload: CreateMembershipAgentPayload): Promise<ApiResponse<CreateMembershipAgentResponse>> => {
    const response = await API.post<ApiResponse<CreateMembershipAgentResponse>>(
        `/api/v2/memberships/create-agent?businessCode=${params.businessCode}&userType=${params.userType}`,
        payload
    );
    return response.data;
};

export const getMembershipAgents = async (params: {
    businessCode: string;
    pageNumber?: number;
    pageSize?: number;
}): Promise<ApiResponse<MembershipAgentListItem[]> & { count?: number; totalPages?: number }> => {
    const searchParams = new URLSearchParams({ businessCode: params.businessCode });
    if (params.pageNumber != null) searchParams.set('pageNumber', String(params.pageNumber));
    if (params.pageSize != null) searchParams.set('pageSize', String(params.pageSize));
    const response = await API.get<
        ApiResponse<MembershipAgentListItem[]> & {
            count?: number;
            totalPages?: number;
        }
    >(`/api/v2/memberships/agents?${searchParams.toString()}`);
    return response.data;
};

export const getMembershipAgentDetails = async (params: {
    userId: string;
    businessCode: string;
}): Promise<MembershipAgentDetailsResponse> => {
    const response = await API.get<MembershipAgentDetailsResponse>(
        `/api/v2/memberships/agent-details?userId=${params.userId}&businessCode=${params.businessCode}`);
    return response.data;
};

export const getMembershipAgentFarmers = async (params: {
    userId: string;
    businessCode: string;
    pageNumber?: number;
    pageSize?: number;
}): Promise<ApiResponse<MembershipAgentFarmerListItem[]>> => {
    const searchParams = new URLSearchParams({ userId: params.userId, businessCode: params.businessCode });
    if (params.pageNumber != null) searchParams.set('pageNumber', String(params.pageNumber));
    if (params.pageSize != null) searchParams.set('pageSize', String(params.pageSize));
    const response = await API.get<ApiResponse<MembershipAgentFarmerListItem[]>>(
        `/api/v2/memberships/agent-farmers?${searchParams.toString()}`
    );
    return response.data;
};

export const membershipAssignAgentToFarmer = async (params: {
    businessCode: string;
    agentUserId: string;
    farmerUserId: string;
}): Promise<ApiResponse<MembershipAssignAgentToFarmerResponse>> => {
    const response = await API.put<ApiResponse<MembershipAssignAgentToFarmerResponse>>(
        `/api/v2/memberships/assign-agent-to-farmer?businessCode=${params.businessCode}&agentUserId=${params.agentUserId}&farmerUserId=${params.farmerUserId}`
    );
    return response.data;
};