import { ApiResponse } from '../admin/warehouses/types';

import { AddLocationInventoryPayload, AgentManagementOverviewResponse, AssignAgentLocationPayload, AssignAgentRolePayload, AssignAgentToLocationPayload, ChangeAgentLocationPayload, CreateAgentPayload, CreateAgentResponse, CreateLocationPayload, CreateLocationResponse, CreateOrganizationFarmerPayload, CreateOrganizationMembershipPayload, CreateOrganizationRolePayload, CreateOrganizationRoleResponse, CreateProductPayload, DeleteLocationInventoryPayload, DeleteSubWarehousePayload, EditAgentPayload, GetAgentActivityLogResponse, GetAgentDetailsResponse, GetAgentInputAllocationResponse, GetAgentLocationAssignmentResponse, GetAgentPerformanceSummaryResponse, GetAgentsResponse, GetAgentSubscribersResponse, GetAgentTransactionHistoryResponse, GetLocationActivityResponse, GetLocationAgentResponse, GetLocationAgentsResponse, GetLocationDashboardResponse, GetLocationDetailsResponse, GetLocationFormLovListResponse, GetLocationInventoryResponse, GetLocationsByAgentResponse, GetLocationsResponse, GetLocationTypesResponse, GetOrganizationFarmerDetailResponse, GetOrganizationFarmerFinancePaymentHistoryResponse, GetOrganizationFarmerFinancePaymentOverviewResponse, GetOrganizationFarmerFinancingDetailResponse, GetOrganizationFarmerFinancingHistoryResponse, GetOrganizationFarmerFinancingOverviewResponse, GetOrganizationFarmerOverviewResponse, GetOrganizationFarmerSalesHistoryResponse, GetOrganizationFarmerSalesOverviewResponse, GetOrganizationFarmersResponse, GetOrganizationMembershipOverviewResponse, GetOrganizationMembershipsResponse, GetOrganizationProductCategoriesResponse, GetOrganizationRolesResponse, GetProductDetailsResponse, GetProductsResponse, GetSubWarehousesResponse, OrganizationAssignAgentToFarmerResponse, OrganizationFarmerBulkUploadResponse, OrganizationFarmerFarmsResponse, OrganizationMembershipBulkUploadResponse, OrganizationMembershipDetailResponse, OrganizationMembershipFarmersResponse, OrganizationProfilePayload, ReassignPrimaryAgentPayload, RemoveAgentFromLocationPayload } from './type';

import { API } from '@/config';
import { getFarmDetails } from '@/services/agent';
import { FarmDetailsDto } from '@/services/agent/type';


export const getLocationTypes = async (params: {
  businessCode: string;
}): Promise<GetLocationTypesResponse> => {
  const response = await API.get<GetLocationTypesResponse>(
    `/api/lov/location-types?businessCode=${params.businessCode}`,
  );
  return response.data;
};

/**
 * LOV: modules assignable to a location (`moduleIds` on create/edit payload).
 * Path aligns with other organization LOVs; update if backend differs.
 */
export const getLocationModulesLov = async (params: {
  businessCode: string;
}): Promise<GetLocationFormLovListResponse> => {
  const response = await API.get<GetLocationFormLovListResponse>(
    `/api/lov/system-modules?businessCode=${encodeURIComponent(params.businessCode)}`,
  );
  return response.data;
};

export const getLocationStorageCategoriesLov = async (params: {
  businessCode: string;
}): Promise<GetLocationFormLovListResponse> => {
  const response = await API.get<GetLocationFormLovListResponse>(
    `/api/lov/storage-categories?businessCode=${encodeURIComponent(params.businessCode)}`,
  );
  return response.data;
};

/**
 * LOV: temperature control types (`temperatureControlTypeId` on create/edit payload).
 */
export const getLocationTemperatureControlTypesLov = async (params: {
  businessCode: string;
}): Promise<GetLocationFormLovListResponse> => {
  const response = await API.get<GetLocationFormLovListResponse>(
    `/api/lov/temperature-control-types?businessCode=${encodeURIComponent(params.businessCode)}`,
  );
  return response.data;
};

export const createOrganizationRole = async (params: {
  businessCode: string;
}, payload: CreateOrganizationRolePayload): Promise<CreateOrganizationRoleResponse> => {
  const response = await API.post<CreateOrganizationRoleResponse>(
    `/api/v2/organization/create-role?businessCode=${params.businessCode}`,
    payload
  );
  return response.data;
};

export const getOrganizationRoles = async (params: {
  businessCode: string;
}): Promise<GetOrganizationRolesResponse> => {
  const response = await API.get<GetOrganizationRolesResponse>(
    `/api/v2/organization/roles?businessCode=${params.businessCode}`,
  );
  return response.data;
};
export const createOrganizationProfile = async (params: {
  businessCode: string;
  userId: string;
  userType: string;
}, payload: OrganizationProfilePayload): Promise<ApiResponse<unknown>> => {
  const env = import.meta.env.VITE_ENV as string;
  const response = await API.post<ApiResponse<unknown>>(
    `/api/v2/account/create-organization-profile?businessCode=${params.businessCode}&userId=${params.userId}&userType=${params.userType}&env=${env}`
    , {
      ...payload,
    }
  );
  return response.data;
};

// Apis for Organization Agent Management Features 
export const createAgent = async (params: {
  businessCode: string;
  userType: string;
}, payload: CreateAgentPayload): Promise<CreateAgentResponse> => {
  const response = await API.post<CreateAgentResponse>(
    `/api/v2/organization/create-agent?businessCode=${params.businessCode}&userType=${params.userType}`,
    payload
  );
  return response.data;
};

/**
 * Updates an existing organization agent's profile fields.
 *
 * @param params - `businessCode` and agent `userId` (query).
 * @param payload - Identity, contact, and address fields (no role/location).
 * @returns Standard API envelope.
 */
export const editAgent = async (
  params: { businessCode: string; userId: string, userType: string },
  payload: EditAgentPayload,
): Promise<ApiResponse<unknown>> => {
  const response = await API.post<ApiResponse<unknown>>(
    `/api/v2/organization/edit-agent?businessCode=${encodeURIComponent(params.businessCode)}&userType=${params.userType}&userId=${encodeURIComponent(params.userId)}`,
    payload,
  );
  return response.data;
};

export const getAgents = async (params: {
  businessCode: string;
  pageNumber?: number;
  pageSize?: number;
}): Promise<GetAgentsResponse> => {
  const searchParams = new URLSearchParams({ businessCode: params.businessCode });
  if (params.pageNumber != null) {
    searchParams.set('pageNumber', String(params.pageNumber));
  }
  if (params.pageSize != null) {
    searchParams.set('pageSize', String(params.pageSize));
  }
  const response = await API.get<GetAgentsResponse>(
    `/api/v2/organization/agents?${searchParams.toString()}`,
  );
  return response.data;
};


export const getAgentDetails = async (params: {
  businessCode: string;
  userId: string;
}): Promise<GetAgentDetailsResponse> => {
  const response = await API.get<GetAgentDetailsResponse>(
    `/api/v2/organization/agent-detail?businessCode=${params.businessCode}&userId=${params.userId}`,
  );
  return response.data;
};

export const getAgentLocationAssignment = async (params: {
  businessCode: string;
  userId: string;
}): Promise<GetAgentLocationAssignmentResponse> => {
  const response = await API.get<GetAgentLocationAssignmentResponse>(
    `/api/v2/organization/agent-locations?businessCode=${params.businessCode}&userId=${params.userId}`,
  );
  return response.data;
};

export const getAgentInputAllocation = async (params: {
  businessCode: string;
  userId: string;
}): Promise<GetAgentInputAllocationResponse> => {
  const response = await API.get<GetAgentInputAllocationResponse>(
    `/api/v2/organization/agent-input-allocation?businessCode=${params.businessCode}&userId=${params.userId}`,
  );
  return response.data;
};

export const getAgentPerformanceSummary = async (params: {
  businessCode: string;
  userId: string;
}): Promise<GetAgentPerformanceSummaryResponse> => {
  const response = await API.get<GetAgentPerformanceSummaryResponse>(
    `/api/v2/organization/agent-performance-summary?businessCode=${params.businessCode}&userId=${params.userId}`,
  );
  return response.data;
};

export const getAgentActivityLog = async (params: {
  businessCode: string;
  userId: string;
  pageNumber?: number;
  pageSize?: number;
}): Promise<GetAgentActivityLogResponse> => {
  const pageNumber = params.pageNumber ?? 1;
  const pageSize = params.pageSize ?? 10;
  const response = await API.get<GetAgentActivityLogResponse>(
    `/api/v2/organization/agent-activity-log?businessCode=${params.businessCode}&userId=${params.userId}&pageNumber=${pageNumber}&pageSize=${pageSize}`,
  );
  return response.data;
};

export const getAgentTransactionHistory = async (params: {
  businessCode: string;
  userId: string;
}): Promise<GetAgentTransactionHistoryResponse> => {
  const response = await API.get<GetAgentTransactionHistoryResponse>(
    `/api/v2/organization/agent-transaction-history?businessCode=${params.businessCode}&userId=${params.userId}`,
  );
  return response.data;
};

export const getAgentSubscribers = async (params: {
  businessCode: string;
  userId: string;
}): Promise<GetAgentSubscribersResponse> => {
  const response = await API.get<GetAgentSubscribersResponse>(
    `/api/v2/organization/agent-subscribers?businessCode=${params.businessCode}&userId=${params.userId}`,
  );
  return response.data;
};

export const assignAgentRole = async (params: {
  businessCode: string;
  userId: string;
}, payload: AssignAgentRolePayload): Promise<ApiResponse<unknown>> => {
  const response = await API.post<ApiResponse<unknown>>(
    `/api/v2/organization/assign-agent-role?businessCode=${params.businessCode}&userId=${params.userId}`,
    payload
  );
  return response.data;
};

export const assignAgentLocation = async (params: {
  businessCode: string;
  id: string;
}, payload: AssignAgentLocationPayload): Promise<ApiResponse<unknown>> => {
  const response = await API.post<ApiResponse<unknown>>(
    `/api/v2/organization/assign-agent-location?businessCode=${params.businessCode}&id=${params.id}`,
    payload
  );
  return response.data;
};

export const changeAgentLocation = async (params: {
  businessCode: string;
  userId: string;
}, payload: ChangeAgentLocationPayload): Promise<ApiResponse<unknown>> => {
  const response = await API.post<ApiResponse<unknown>>(
    `/api/v2/organization/change-agent-location?businessCode=${params.businessCode}&userId=${params.userId}`,
    payload
  );
  return response.data;
};

export const agentManagementOverview = async (params: {
  businessCode: string;
}): Promise<AgentManagementOverviewResponse> => {
  const response = await API.get<AgentManagementOverviewResponse>(
    `/api/v2/organization/agent-mgt-overview?businessCode=${params.businessCode}`,
  );
  return response.data;
};


// Apis for Organization Farmer Management Features
export const getOrganizationFarmerDetails = async (params: {
  userId: string;
  businessCode: string;
}): Promise<GetOrganizationFarmerDetailResponse> => {

  const response = await API.get<GetOrganizationFarmerDetailResponse>(
    `/api/v2/organization/farmer-detail?businessCode=${params.businessCode}&userId=${params.userId}`,
  );
  return response.data;
};

export const getOrganizationFarmDetails = async (params: {
  businessCode: string;
  farmId: string;
}): Promise<FarmDetailsDto | null> => {
  const res = await getFarmDetails(params);
  return res.data;
};

// Apis for Organization Farmer Management Features
export const createOrganizationFarmer = async (params: {
  businessCode: string;
  userType: string;
}, payload: CreateOrganizationFarmerPayload): Promise<ApiResponse<unknown>> => {
  const response = await API.post<ApiResponse<unknown>>(
    `/api/v2/organization/create-farmer?businessCode=${params.businessCode}&userType=${params.userType}`,
    payload
  );
  return response.data;
};

export const getOrganizationFarmers = async (params: {
  businessCode: string;
  search?: string;
  pageNumber?: number;
  pageSize?: number;
}): Promise<GetOrganizationFarmersResponse> => {
  const searchParams = new URLSearchParams({ businessCode: params.businessCode });
  if (params.pageNumber != null) {
    searchParams.set('pageNumber', String(params.pageNumber));
  }
  if (params.pageSize != null) {
    searchParams.set('pageSize', String(params.pageSize));
  }
  if (params.search != null) {
    searchParams.set('searchParam', String(params.search));
  }
  const response = await API.get<GetOrganizationFarmersResponse>(
    `/api/v2/organization/farmers?${searchParams.toString()}`,
  );
  return response.data;
};

export const getOrganizationFarmerDetail = async (params: {
  businessCode: string;
  userId: string;
}): Promise<GetOrganizationFarmerDetailResponse> => {
  const response = await API.get<GetOrganizationFarmerDetailResponse>(
    `/api/v2/organization/farmer-detail?businessCode=${params.businessCode}&userId=${params.userId}`,
  );
  return response.data;
};

export const getOrganizationFarmerOverview = async (params: {
  businessCode: string;
}): Promise<GetOrganizationFarmerOverviewResponse> => {
  const response = await API.get<GetOrganizationFarmerOverviewResponse>(
    `/api/v2/organization/farmer-mgt-overview?businessCode=${params.businessCode}`,
  );
  return response.data;
};



export const createOrganizationFarmerBulkUpload = async (params: {
  businessCode: string;
  userType: string;
}, payload: FormData): Promise<OrganizationFarmerBulkUploadResponse> => {
  const response = await API.post<OrganizationFarmerBulkUploadResponse>(
    `/api/v2/organization/bulk-onboard?userType=${params.userType}&businessCode=${params.businessCode}`,
    payload,
    {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    }
  );
  return response.data;
};

export const OrganizationAssignMembershipToFarmer = async (params: {
  businessCode: string;
  membershipIds: number[];
  farmerUserId: string;
}): Promise<ApiResponse<unknown>> => {
  const payload = {
    membershipIds: params.membershipIds,
  };
  const response = await API.put<ApiResponse<unknown>>(
    `/api/v2/organization/assign-cooperatives-to-farmer?farmerUserId=${params.farmerUserId}&businessCode=${params.businessCode}`, payload
  );
  return response.data;
};

export const OrganizationRemoveMembershipFromFarmer = async (params: {
  businessCode: string;
  farmerUserId: string;
  membershipIds: number[];
}): Promise<ApiResponse<unknown>> => {
  const searchParams = new URLSearchParams({
    businessCode: params.businessCode,
    farmerUserId: params.farmerUserId,
  });
  const response = await API.put<ApiResponse<unknown>>(
    `/api/v2/organization/remove-farmer-from-cooperative?${searchParams.toString()}`,
    {
      membershipIds: params.membershipIds,
    },
  );
  return response.data;
};


// endpoints for organization farmer sales history
export const getOrganizationFarmerSalesHistory = async (params: {
  farmerUserId: string;
}): Promise<GetOrganizationFarmerSalesHistoryResponse> => {
  const response = await API.get<GetOrganizationFarmerSalesHistoryResponse>(
    `/api/v2/organization/farmer/sales-history?farmerUserId=${params.farmerUserId}`,
  );
  return response.data;
};

export const getOrganizationFarmerSalesOverview = async (params: {
  farmerUserId: string;
  businessCode: string;
}): Promise<GetOrganizationFarmerSalesOverviewResponse> => {
  const response = await API.get<GetOrganizationFarmerSalesOverviewResponse>(
    `/api/v2/organization/farmer/sales-overview?farmerUserId=${params.farmerUserId}&businessCode=${params.businessCode}`,
  );
  return response.data;
};


// endpoints for organization farmer financing
export const getOrganizationFarmerFinancingOverview = async (params: {
  farmerUserId: string;
  businessCode: string;
}): Promise<GetOrganizationFarmerFinancingOverviewResponse> => {
  const response = await API.get<GetOrganizationFarmerFinancingOverviewResponse>(
    `/api/v2/organization/farmer/input-financing-overview?farmerUserId=${params.farmerUserId}&businessCode=${params.businessCode}`,
  );
  return response.data;
};

export const getOrganizationFarmerFinancingHistory = async (params: {
  farmerUserId: string;
  businessCode: string;
  pageNumber?: number;
  pageSize?: number;
}): Promise<GetOrganizationFarmerFinancingHistoryResponse> => {
  const pageNumber = params.pageNumber ?? 1;
  const pageSize = params.pageSize ?? 10;
  const response = await API.get<GetOrganizationFarmerFinancingHistoryResponse>(
    `/api/v2/organization/farmer/input-financing-history?farmerUserId=${params.farmerUserId}&businessCode=${params.businessCode}&pageNumber=${pageNumber}&pageSize=${pageSize}`,
  );
  return response.data;
};

export const getOrganizationFarmerFinancingDetail = async (params: {
  id: number;
  businessCode: string;
}): Promise<GetOrganizationFarmerFinancingDetailResponse> => {
  const response = await API.get<GetOrganizationFarmerFinancingDetailResponse>(
    `/api/v2/organization/farmer/input-financing-detail?id=${params.id}&businessCode=${params.businessCode}`,
  );
  return response.data;
};

// endpoints for organization farmer finance payment

export const getOrganizationFarmerFinancePaymentHistory = async (params: {
  farmerUserId: string;
  businessCode: string;
  pageNumber?: number;
  pageSize?: number;
}): Promise<GetOrganizationFarmerFinancePaymentHistoryResponse> => {
  const pageNumber = params.pageNumber ?? 1;
  const pageSize = params.pageSize ?? 10;
  const response = await API.get<GetOrganizationFarmerFinancePaymentHistoryResponse>(
    `/api/v2/organization/farmer/input-payment-history?farmerUserId=${params.farmerUserId}&businessCode=${params.businessCode}&pageNumber=${pageNumber}&pageSize=${pageSize}`,
  );
  return response.data;
};

export const getOrganizationFarmerFinancePaymentOverview = async (params: {
  farmerUserId: string;
  businessCode: string;
}): Promise<GetOrganizationFarmerFinancePaymentOverviewResponse> => {
  const response = await API.get<GetOrganizationFarmerFinancePaymentOverviewResponse>(
    `/api/v2/organization/farmer/input-payment-overview?farmerUserId=${params.farmerUserId}&businessCode=${params.businessCode}`,
  );
  return response.data;
};



// endpoint to deactivater farmer
export const OrganizationDeactivateFarmer = async (params: {
  farmerUserId: string;
  reason?: string;
}): Promise<ApiResponse<unknown>> => {
  const response = await API.put<ApiResponse<unknown>>(
    `/api/v2/organization/deactivate-farmer?farmerUserId=${params.farmerUserId}`,
    params.reason ? { reason: params.reason } : undefined,
  );
  return response.data;
};




export const OrganizationAssignAgentToFarmer = async (params: {
  businessCode: string;
  farmerUserId: string;
  agentIds: number[];
}): Promise<ApiResponse<OrganizationAssignAgentToFarmerResponse>> => {
  const payload = {
    agentIds: params.agentIds,
  };
  const response = await API.put<ApiResponse<OrganizationAssignAgentToFarmerResponse>>(
    `/api/v2/organization/assign-agent-to-farmer?farmerUserId=${params.farmerUserId}&businessCode=${params.businessCode}`, payload
  );
  return response.data;
};

export const OrganizationChangeFarmerAgents = async (params: {
  businessCode: string;
  farmerUserId: string;
  agentIds: number[];
}): Promise<ApiResponse<OrganizationAssignAgentToFarmerResponse>> => {
  const payload = {
    agentIds: params.agentIds,
  };
  const response = await API.put<ApiResponse<OrganizationAssignAgentToFarmerResponse>>(
    `/api/v2/organization/change-farmer-agents?farmerUserId=${params.farmerUserId}&businessCode=${params.businessCode}`, payload
  );
  return response.data;
};

export const OrganizationRemoveFarmerFromAgent = async (params: {
  businessCode: string;
  FarmerUserId: string;
  agentIds: number[];
}): Promise<ApiResponse<OrganizationAssignAgentToFarmerResponse>> => {
  const payload = {
    agentIds: params.agentIds,
  };
  const response = await API.put<ApiResponse<OrganizationAssignAgentToFarmerResponse>>(
    `/api/v2/organization/remove-farmer-from-agent?FarmerUserId=${params.FarmerUserId}&businessCode=${params.businessCode}`, payload
  );
  return response.data;
};

// endpoint for organization farmer farm mapping
export const getOrganizationFarmerFarms = async (params: {
  businessCode: string;
  farmerUserId: string;
}): Promise<ApiResponse<OrganizationFarmerFarmsResponse>> => {
  const response = await API.get<ApiResponse<OrganizationFarmerFarmsResponse>>(
    `/api/v2/organization/farmer/farms?businessCode=${params.businessCode}&farmerUserId=${params.farmerUserId}`,
  );
  return response.data;
};


// endpoint for organization membership management
export const getOrganizationMemberships = async (params: {
  businessCode: string;
  pageNumber: number;
  pageSize: number;
  search?: string;
}): Promise<GetOrganizationMembershipsResponse> => {
  const queryParams = new URLSearchParams({
    businessCode: params.businessCode,
    pageNumber: params.pageNumber.toString(),
    pageSize: params.pageSize.toString(),
  });

  if (params.search) {
    queryParams.append('searchParam', params.search);
  }

  const response = await API.get<GetOrganizationMembershipsResponse>(
    `/api/v2/organization/memberships?${queryParams.toString()}`,
  );
  return response.data;
};

export const createOrganizationMembership = async (params: {
  businessCode: string;
  userType: string;
}, payload: CreateOrganizationMembershipPayload): Promise<ApiResponse<unknown>> => {
  const response = await API.post<ApiResponse<unknown>>(
    `/api/v2/organization/create-membership?businessCode=${params.businessCode}&userType=${params.userType}`,
    payload
  );
  return response.data;
};

export const getOrganizationMembershipOverview = async (params: {
  businessCode: string;
}): Promise<GetOrganizationMembershipOverviewResponse> => {
  const response = await API.get<GetOrganizationMembershipOverviewResponse>(
    `/api/v2/organization/membership-mgt-overview?businessCode=${params.businessCode}`,
  );
  return response.data;
};

export const OrganizationMembershipCreateFarmer = async (params: {
  businessCode: string;
  userType: string;
  userId: string;
  payload: CreateOrganizationFarmerPayload;
}): Promise<ApiResponse<unknown>> => {
  const response = await API.post<ApiResponse<unknown>>(
    `/api/v2/organization/membership/create-farmer?businessCode=${params.businessCode}&userType=${params.userType}&userId=${params.userId}`, {
    ...params.payload,
  }
  );
  return response.data;
};

export const OrganizationMembershipDetail = async (params: {
  businessCode: string;
  userId: string;
}): Promise<OrganizationMembershipDetailResponse> => {
  const response = await API.get<OrganizationMembershipDetailResponse>(
    `/api/v2/organization/membership-detail?businessCode=${params.businessCode}&userId=${params.userId}`,
  );
  return response.data;
};


export const OrganizationMembershipFarmerFaceCapture = async (params: {
  businessCode: string;
  userId: string;
  payload: FormData;
}): Promise<ApiResponse<unknown>> => {
  const response = await API.post<ApiResponse<unknown>>(
    `/api/v2/profile/farmer-face-capture?businessCode=${params.businessCode}&userId=${params.userId}`, {
    ...params.payload,
  }
  );
  return response.data;
};


export const OrganizationMembershipFarmers = async (params: {
  businessCode: string;
  userId: string;
  pageNumber?: number;
  pageSize?: number;
}): Promise<OrganizationMembershipFarmersResponse> => {
  const response = await API.get<OrganizationMembershipFarmersResponse>(
    `/api/v2/organization/membership/farmers?businessCode=${params.businessCode}&userId=${params.userId}&pageNumber=${params.pageNumber}&pageSize=${params.pageSize}`,
  );
  return response.data;
};

export const createOrganizationMembershipBulkUpload = async (params: {
  businessCode: string;
  userType: string;
}, payload: FormData): Promise<OrganizationMembershipBulkUploadResponse> => {
  const response = await API.post<OrganizationMembershipBulkUploadResponse>(
    `/api/v2/organization/upload-bulk-membership?userType=${params.userType}&businessCode=${params.businessCode}`,
    payload,
    {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    },
  );
  return response.data;
};
// Endpoints for organization warehouse management
export const getLocations = async (params: {
  businessCode: string;
  pageNumber?: number;
  pageSize?: number;
}): Promise<GetLocationsResponse> => {
  const searchParams = new URLSearchParams({ businessCode: params.businessCode });
  if (params.pageNumber != null) {
    searchParams.set('pageNumber', String(params.pageNumber));
  }
  if (params.pageSize != null) {
    searchParams.set('pageSize', String(params.pageSize));
  }
  const response = await API.get<GetLocationsResponse>(
    `/api/v2/organization/locations?${searchParams.toString()}`,
  );
  return response.data;
};

/**
 * Fetches warehouse locations assigned to the current agent.
 * API returns a double envelope: outer `data` wraps a paginated locations payload.
 *
 * @param params - businessCode for the agent’s organization context
 * @returns Nested locations response (`data.data` is the location list)
 */
export const getLocationsByAgent = async (params: {
  businessCode: string;
}): Promise<GetLocationsByAgentResponse> => {
  const response = await API.get<GetLocationsByAgentResponse>(
    `/api/v2/organization/locations-by-agent?businessCode=${params.businessCode}`,
  );
  return response.data;
};

export const getLocationDetails = async (params: {
  businessCode: string;
  id: number;
}): Promise<GetLocationDetailsResponse> => {
  const response = await API.get<GetLocationDetailsResponse>(
    `/api/v2/organization/location?businessCode=${params.businessCode}&id=${params.id}`,
  );
  return response.data;
};

export const getLocationAgent = async (params: {
  businessCode: string;
  id: number;
}): Promise<GetLocationAgentResponse> => {
  const response = await API.get<GetLocationAgentResponse>(
    `/api/v2/organization/location-agents?id=${params.id}&businessCode=${params.businessCode}`,
  );
  return response.data;
};


export const getLocationActivity = async (params: {
  businessCode: string;
  id: number;
}): Promise<GetLocationActivityResponse> => {
  const response = await API.get<GetLocationActivityResponse>(
    `/api/v2/organization/location-activity?businessCode=${params.businessCode}&id=${params.id}`,
  );
  return response.data;
};

export const assignAgentToLocation = async (params: {
  businessCode: string;
  id: number;
}, payload: AssignAgentToLocationPayload): Promise<ApiResponse<unknown>> => {
  const response = await API.post<ApiResponse<unknown>>(
    `/api/v2/organization/assign-agent?businessCode=${params.businessCode}&id=${params.id}`,
    payload
  );
  return response.data;
};

export const createLocation = async (params: {
  businessCode: string;
}, payload: CreateLocationPayload): Promise<ApiResponse<unknown>> => {
  const response = await API.post<ApiResponse<unknown>>(
    `/api/v2/organization/create-location?businessCode=${params.businessCode}`,
    payload
  );
  return response.data;
};

export const editLocation = async (params: {
  businessCode: string;
  id: number;
}, payload: CreateLocationPayload): Promise<CreateLocationResponse> => {
  const response = await API.patch<CreateLocationResponse>(
    `/api/v2/organization/edit-location?businessCode=${params.businessCode}&id=${params.id}`,
    payload
  );
  return response.data;
};

export const deleteLocation = async (params: {
  businessCode: string;
  id: number;
}): Promise<ApiResponse<unknown>> => {
  const response = await API.delete<ApiResponse<unknown>>(
    `/api/v2/organization/delete-location?businessCode=${params.businessCode}&Id=${params.id}`,
  );
  return response.data;
};

export const getLocationDashboard = async (params: {
  businessCode: string;
}): Promise<GetLocationDashboardResponse> => {
  const response = await API.get<GetLocationDashboardResponse>(
    `/api/v2/organization/location-overview?businessCode=${params.businessCode}`,
  );
  return response.data;
};

export const getLocationInventory = async (params: {
  businessCode: string;
  id: number;
  pageNumber?: number;
  pageSize?: number;
}): Promise<GetLocationInventoryResponse> => {
  const query = new URLSearchParams({
    businessCode: params.businessCode,
    id: String(params.id),
  });
  if (params.pageNumber != null) {
    query.set('pageNumber', String(params.pageNumber));
  }
  if (params.pageSize != null) {
    query.set('pageSize', String(params.pageSize));
  }
  const response = await API.get<GetLocationInventoryResponse>(
    `/api/v2/organization/location-inventory?${query.toString()}`,
  );
  return response.data;
};


export const addLocationInventory = async (params: {
  businessCode: string;
  id: number;
}, payload: AddLocationInventoryPayload): Promise<ApiResponse<unknown>> => {
  const response = await API.post<ApiResponse<unknown>>(
    `/api/v2/organization/add-inventory?businessCode=${params.businessCode}&id=${params.id}`,
    payload
  );
  return response.data;
};

/**
 * Updates an existing inventory record.
 *
 * @param params.id - The inventory record id (NOT the parent warehouse location id).
 */
export const updateLocationInventory = async (params: {
  businessCode: string;
  id: number;
}, payload: AddLocationInventoryPayload): Promise<ApiResponse<unknown>> => {
  const response = await API.patch<ApiResponse<unknown>>(
    `/api/v2/organization/update-inventory?businessCode=${params.businessCode}&id=${params.id}`,
    payload
  );
  return response.data;
};

/**
 * Permanently removes an inventory record by id.
 *
 * @param params - `businessCode` and the inventory record `id`.
 * @param payload - Confirms intent with a free-text `reason` and optional `forceDelete`.
 */
export const deleteLocationInventory = async (
  params: {
    businessCode: string;
    id: number;
  },
  payload: DeleteLocationInventoryPayload,
): Promise<ApiResponse<unknown>> => {
  const response = await API.delete<ApiResponse<unknown>>(
    `/api/v2/organization/delete-inventory?businessCode=${params.businessCode}&Id=${params.id}`,
    {
      data: payload,
    },
  );
  return response.data;
};

export const getSubWarehouses = async (params: {
  businessCode: string;
  id: number;
  pageNumber?: number;
  pageSize?: number;
}): Promise<GetSubWarehousesResponse> => {
  const query = new URLSearchParams({
    businessCode: params.businessCode,
    id: String(params.id),
  });
  if (params.pageNumber != null) {
    query.set('pageNumber', String(params.pageNumber));
  }
  if (params.pageSize != null) {
    query.set('pageSize', String(params.pageSize));
  }
  const response = await API.get<GetSubWarehousesResponse>(
    `/api/v2/organization/sublocations/by-parent?${query.toString()}`,
  );
  return response.data;
};

/**
 * Lists all sub-warehouses for the organization (no parent location id).
 *
 * @param params - `businessCode` and optional pagination.
 */
export const getAllSubWarehouses = async (params: {
  businessCode: string;
  pageNumber?: number;
  pageSize?: number;
}): Promise<GetSubWarehousesResponse> => {
  const query = new URLSearchParams({
    businessCode: params.businessCode,
  });
  if (params.pageNumber != null) {
    query.set('pageNumber', String(params.pageNumber));
  }
  if (params.pageSize != null) {
    query.set('pageSize', String(params.pageSize));
  }
  const response = await API.get<GetSubWarehousesResponse>(
    `/api/v2/organization/sublocations?${query.toString()}`,
  );
  return response.data;
};

/**
 * Lists all location inventory for the organization (no location id).
 *
 * @param params - `businessCode` and optional pagination.
 */
export const getAllOrganizationInventory = async (params: {
  businessCode: string;
  pageNumber?: number;
  pageSize?: number;
}): Promise<GetLocationInventoryResponse> => {
  const query = new URLSearchParams({
    businessCode: params.businessCode,
  });
  if (params.pageNumber != null) {
    query.set('pageNumber', String(params.pageNumber));
  }
  if (params.pageSize != null) {
    query.set('pageSize', String(params.pageSize));
  }
  const response = await API.get<GetLocationInventoryResponse>(
    `/api/v2/organization/location-inventory?${query.toString()}`,
  );
  return response.data;
};

export const createSubWarehouse = async (params: {
  businessCode: string;
}, payload: CreateLocationPayload): Promise<ApiResponse<unknown>> => {
  const response = await API.post<ApiResponse<unknown>>(
    `/api/v2/organization/create-sublocation?businessCode=${params.businessCode}`,
    payload
  );
  return response.data;
};

export const editSubWarehouse = async (params: {
  businessCode: string;
  id: number;
}, payload: CreateLocationPayload): Promise<ApiResponse<unknown>> => {
  const response = await API.patch<ApiResponse<unknown>>(
    `/api/v2/organization/edit-sublocation?businessCode=${params.businessCode}&id=${params.id}`,
    payload
  );
  return response.data;
};

/**
 * Permanently removes a sub-warehouse by id.
 *
 * @param params - `businessCode` and the sub-warehouse `id`.
 * @param payload - Confirms intent with a free-text `reason` and optional `forceDelete`.
 */
export const deleteSubWarehouse = async (
  params: {
    businessCode: string;
    id: number;
  },
  payload: DeleteSubWarehousePayload,
): Promise<ApiResponse<unknown>> => {
  const response = await API.delete<ApiResponse<unknown>>(
    `/api/v2/organization/delete-sublocation?businessCode=${params.businessCode}&id=${params.id}`,
    {
      data: payload,
    },
  );
  return response.data;
};






// Endpoints for Product Catalog Management
export const getOrganizationProductCategories = async (params: {
  businessCode: string;
}): Promise<GetOrganizationProductCategoriesResponse> => {
  const response = await API.get<GetOrganizationProductCategoriesResponse>(
    `/api/lov/organization-product-categories?businessCode=${params.businessCode}`,
  );
  return response.data;
};

export const getProducts = async (params: {
  businessCode: string;
  pageNumber?: number;
  pageSize?: number;
}): Promise<GetProductsResponse> => {
  const query = new URLSearchParams({
    businessCode: params.businessCode,
  });
  if (params.pageNumber != null) {
    query.set('pageNumber', String(params.pageNumber));
  }
  if (params.pageSize != null) {
    query.set('pageSize', String(params.pageSize));
  }
  const response = await API.get<GetProductsResponse>(
    `/api/v2/organization/products?${query.toString()}`,
  );
  return response.data;
};


export const createProduct = async (params: {
  businessCode: string;
}, payload: CreateProductPayload): Promise<ApiResponse<unknown>> => {
  const response = await API.post<ApiResponse<unknown>>(
    `/api/v2/organization/create-product?businessCode=${params.businessCode}`,
    payload
  );
  return response.data;
};

export const getProductDetails = async (params: {
  businessCode: string;
  id: number;
}): Promise<GetProductDetailsResponse> => {
  const response = await API.get<GetProductDetailsResponse>(
    `/api/v2/organization/product?businessCode=${params.businessCode}&id=${params.id}`,
  );
  return response.data;
};

export const editProduct = async (params: {
  businessCode: string;
  id: number;
}, payload: CreateProductPayload): Promise<ApiResponse<unknown>> => {
  const response = await API.patch<ApiResponse<unknown>>(
    `/api/v2/organization/update-product?businessCode=${params.businessCode}&id=${params.id}`,
    payload
  );
  return response.data;
};


export const deactivateProduct = async (params: {
  businessCode: string;
  id: number;
}): Promise<ApiResponse<unknown>> => {
  const response = await API.put<ApiResponse<unknown>>(
    `/api/v2/organization/deactivate-product?businessCode=${params.businessCode}&id=${params.id}`,
  );
  return response.data;
};

export const reassignPrimaryAgent = async (params: {
  businessCode: string;
  id: number;
}, payload: ReassignPrimaryAgentPayload): Promise<ApiResponse<unknown>> => {
  const response = await API.put<ApiResponse<unknown>>(
    `/api/v2/organization/reassign-primary-agent?businessCode=${params.businessCode}&id=${params.id}`,
    payload
  );
  return response.data;
};

export const removeAgentFromLocation = async (
  params: {
    businessCode: string;
    id: number;
  },
  payload: RemoveAgentFromLocationPayload,
): Promise<ApiResponse<unknown>> => {
  const response = await API.put<ApiResponse<unknown>>(
    `/api/v2/organization/remove-agent-from-location?businessCode=${params.businessCode}&id=${params.id}`,
    payload,
  );
  return response.data;
};

export const getLocationAgents = async (params: {
  businessCode: string;
  id: number;
}): Promise<GetLocationAgentsResponse> => {
  const response = await API.get<GetLocationAgentsResponse>(
    `/api/v2/organization/location-agents?Id=${params.id}&businessCode=${params.businessCode}`,
  );
  return response.data;
};