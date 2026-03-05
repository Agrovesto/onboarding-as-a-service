import { API } from "../../config";
import {
  ApiResponse,
} from "../admin/warehouses/types";
import { FarmerProfileDto, FarmerProfileResponse } from "../shared/type";

import {
  Membership,
  MembershipType,
  CreateMembershipPayload,
  CreateMembershipFarmerPayload,
  FarmersResponse,
  AddFarmPayload,
  FarmListItem,
  FarmDetailsDto,
  MembershipDashboardData,
  MembershipFarmerListItem,
  MembershipFarmerDetailsResponse,
  MembershipBulkOnboardResponse,
  AgentDashboard,
} from "./type";

// get memberships
export const getMemberships = async (params: {
  businessCode: string;
}) => {
  const response = await API.get<ApiResponse<Membership[]>>(
    `/api/v2/agent/memberships?businessCode=${params.businessCode}`
  );
  return response.data;
}
// create membership
export const createMembership = async (params: {
  businessCode: string;
  userType: string;
}, payloads: CreateMembershipPayload): Promise<ApiResponse<Membership>> => {
  const response = await API.post<ApiResponse<Membership>>(
    `/api/v2/agent/create-membership?businessCode=${params.businessCode}&userType=${params.userType}`
    , {
      ...payloads,
    });
  return response.data;
}

//membership dashboard
export const getMembershipDashboard = async (params: {
  businessCode: string;
  userId: string;
}): Promise<ApiResponse<MembershipDashboardData>> => {
  const response = await API.get<ApiResponse<MembershipDashboardData>>(
    `/api/v2/memberships/dashboard?businessCode=${params.businessCode}&userId=${params.userId}`
  );
  return response.data;
}

// get farmers by membership (agent viewing a membership's farmers - uses userId)
export const getFarmersByMembership = async (params: {
  businessCode: string;
  userId: string;
  pageNumber: number;
  pageSize: number;
}): Promise<ApiResponse<{ farmers: Array<{ farmerUserId: string; fullName: string; farmerLevel: string; totalMappedFarms: number; totalFarmSizeHectares: number }>; totalPages: number }>> => {
  const response = await API.get<ApiResponse<{ farmers: Array<{ farmerUserId: string; fullName: string; farmerLevel: string; totalMappedFarms: number; totalFarmSizeHectares: number }>; totalPages: number }>>(
    `/api/v2/memberships/farmers?businessCode=${params.businessCode}&userId=${params.userId}&pageNumber=${params.pageNumber}&pageSize=${params.pageSize}`
  );
  return response.data;
};

// Membership POV: get all farmers (backend infers membership from auth)
export const getMembershipFarmers = async (params: {
  businessCode: string;
  pageNumber?: number;
  pageSize?: number;
}): Promise<ApiResponse<MembershipFarmerListItem[]> & { count?: number; totalPages?: number }> => {
  const searchParams = new URLSearchParams({ businessCode: params.businessCode });
  if (params.pageNumber != null) searchParams.set('pageNumber', String(params.pageNumber));
  if (params.pageSize != null) searchParams.set('pageSize', String(params.pageSize));
  const response = await API.get<ApiResponse<MembershipFarmerListItem[]> & { count?: number; pageSize?: number; pageNumber?: number; totalPages?: number }>(
    `/api/v2/memberships/farmers?${searchParams.toString()}`
  );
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
  return typeof data === 'object' && data !== null && 'personalInformation' in data
    ? (data)
    : (response.data as unknown as MembershipFarmerDetailsResponse);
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

// assign farmer to membership
export const assignFarmerToMembership = async (params: {
  businessCode: string;
  cooperativeIds: string[];
  Id: number;
}): Promise<ApiResponse<unknown>> => {
  const cooperativeIdsParam = params.cooperativeIds.join(',');
  const response = await API.post<ApiResponse<unknown>>(
    `/api/v2/account/assign-cooperatives-to-farmer?businessCode=${params.businessCode}&cooperativeIds=${cooperativeIdsParam}&id=${params.Id}`
  );
  return response.data;
}

// remove farmer from membership
export const removeFarmerFromMembership = async (params: {
  businessCode: string;
  cooperativeId: number;
  farmerId: string;
}): Promise<ApiResponse<unknown>> => {
  const response = await API.post<ApiResponse<unknown>>(
    `/api/v2/profile/remove-farmer-from-cooperative?businessCode=${params.businessCode}&id=${params.cooperativeId}&userId=${params.farmerId}`
  );
  return response.data;
}

// get membership types
export const getMembershipTypes = async (params: {
  businessCode: string;
}): Promise<ApiResponse<MembershipType[]>> => {
  const response = await API.get<ApiResponse<MembershipType[]>>(
    `/api/lov/membership-types?businessCode=${params.businessCode}`
  );
  return response.data;
}

//update farmer profile
export const updateFarmerProfile = async (params: {
  businessCode: string;
  farmerId: string;
  payload?: {
    // Location fields
    state?: string;
    lga?: string;
    ward?: string;
    location?: string;
    // Personal information fields
    name?: string;
    gender?: string;
    dateOfBirth?: string;
    phoneNumber?: string;
    email?: string | null;
    bvn?: string | null;
    nin?: string | null;
  };
}): Promise<ApiResponse<unknown>> => {
  const response = await API.put<ApiResponse<unknown>>(
    `/api/v2/profile/update-farmer-profile?businessCode=${params.businessCode}&userId=${params.farmerId}`,
    params.payload ?? {}
  );
  return response.data;
}

// upload farmer live image 
export const uploadFarmerLiveImage = async (params: {
  businessCode: string;
  farmerId: string;
  userType?: string;
}, payload: FormData): Promise<ApiResponse<unknown>> => {
  const userType = params.userType ?? 'Farmer';
  const response = await API.post<ApiResponse<unknown>>(
    `/api/v2/profile/face-upload?businessCode=${params.businessCode}&userId=${params.farmerId}&userType=${userType}`,
    payload,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    }
  );
  return response.data;
}

// get farmer profile
export const getFarmerProfile = async (params: {
  userId: string;
}): Promise<FarmerProfileDto> => {
  const response = await API.get<FarmerProfileResponse>(
    `/api/v2/profile/farmer?userId=${params.userId}`
  );

  return response.data.data;
}

// get agent dashbpard 
export const getAgentDashboard = async (params: {
  businessCode: string;
}) => {
  const response = await API.get<ApiResponse<AgentDashboard>>(
    `/api/v2/agent/dashboard?businessCode=${params.businessCode}`
  );
  return response.data;
}


// bulk upload farmers
export const bulkUploadFarmers = async (params: {
  businessCode: string;
  userType: string;
  cooperativeIds: (string | number)[];
}, payload: FormData): Promise<ApiResponse<unknown>> => {
  const idsParam = params.cooperativeIds.map((id) => String(id)).filter(Boolean).join(',');
  const response = await API.post<ApiResponse<unknown>>(
    `/api/v2/account/bulk-onboard?businessCode=${params.businessCode}&userType=${params.userType}&cooperativeIds=${idsParam}`,
    payload,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    }
  );
  return response.data;
}

// get farmers by agent
export const farmersByAgent = async (params: {
  pageSize: number;
  pageNumber: number;
  userId: string;
  businessCode: string;
  startDate: string;
  endDate: string;
  state: string;
  mappingStatus: string;
  cooperativeStatus: string;
}): Promise<FarmersResponse> => {
  const queryParams = new URLSearchParams({
    pageSize: params.pageSize.toString(),
    pageNumber: params.pageNumber.toString(),
    userId: params.userId,
    businessCode: params.businessCode,
    startDate: params.startDate,
    endDate: params.endDate,
    state: params.state,
    mappingStatus: params.mappingStatus,
    cooperativeStatus: params.cooperativeStatus,
  });

  const response = await API.get<FarmersResponse>(
    `/api/v2/agent/farmers?${queryParams.toString()}`
  );
  return response.data;
}

//add farm
// export const addFarm = async (
//   params: {
//     businessCode: string;
//     farmerId: string;
//     farmId?: string;
//   },
//   payloads: AddFarmPayload
// ): Promise<ApiResponse<unknown>> => {
//   const query = new URLSearchParams({
//     farmerId: params.farmerId,
//     businessCode: params.businessCode,
//   });
//   if (params.farmId) query.set('farmId', params.farmId);
//   const response = await API.post<ApiResponse<unknown>>(
//     `/api/v2/farms/submit-farm?${query.toString()}`,
//     payloads,
//     {
//       headers: {
//         "Content-Type": "multipart/form-data",
//       },
//     }
//   );
//   return response.data;
// };
export const addFarm = async (
  params: {
    businessCode: string;
    farmerId: string;
    farmId?: string;
  },
  payload: AddFarmPayload
): Promise<ApiResponse<unknown>> => {

  const query = new URLSearchParams({
    farmerId: params.farmerId,
    businessCode: params.businessCode,
  });

  if (params.farmId) query.set('farmId', params.farmId);

  const formData = new FormData();

  formData.append("OwnershipType", payload.ownershipType);
  formData.append("FarmName", payload.farmName);
  formData.append("FarmLocation", payload.farmLocation);
  formData.append("FarmState", payload.farmState);
  formData.append("FarmLga", payload.farmLga);
  formData.append("FarmWard", payload.farmWard);
  formData.append("SizeInHectares", payload.sizeInHectares.toString());
  formData.append("SizeInKm", payload.sizeInKm.toString());


  payload.documentTypes.forEach(type => {
    formData.append("DocumentTypes", type);
  });

  payload.documents.forEach(file => {
    formData.append("Documents", file);
  });

  const response = await API.post<ApiResponse<unknown>>(
    `/api/v2/farms/submit-farm?${query.toString()}`,
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    }
  );

  return response.data;
};
// get farm details (optional farmId if backend supports single-farm fetch)
export const getFarmDetails = async (params: {
  businessCode: string;
  farmId: string;
}): Promise<ApiResponse<FarmDetailsDto>> => {
  const searchParams = new URLSearchParams({
    businessCode: params.businessCode,
    farmId: params.farmId,
  });
  const response = await API.get<ApiResponse<FarmDetailsDto>>(
    `/api/v2/farms/details?${searchParams.toString()}`
  );
  return response.data;
};

// get farmer farms list
export const getFarmerFarm = async (params: {
  businessCode: string;
  farmerId: string;
}): Promise<ApiResponse<FarmListItem[]>> => {
  const response = await API.get<ApiResponse<FarmListItem[]>>(
    `/api/v2/farms/by-farmer?businessCode=${params.businessCode}&farmerId=${params.farmerId}`
  );
  return response.data;
};

// get all farms by agent
export const getAllFarmsByAgent = async (params: {
  businessCode: string;
  userId?: string;
}): Promise<ApiResponse<FarmListItem[]>> => {
  const response = await API.get<ApiResponse<FarmListItem[]>>(
    `/api/v2/farms/by-agent?businessCode=${params.businessCode}&userId=${params.userId ?? ''}`
  );
  return response.data;
};

// Export agentManagementApis object for backward compatibility
export const agentManagementApis = {
  farmersByAgent,
  addFarm,
  getFarmDetails,
  getFarmerFarm,
  getAllFarmsByAgent,
};