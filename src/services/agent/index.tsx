import { API } from "../../config";
import {
  ApiResponse,
} from "../admin/warehouses/types";
import { FarmerProfileDto, FarmerProfileResponse } from "../shared/type";

import {
  Membership,
  MembershipType,
  CreateMembershipPayload,
  FarmersResponse,
  AddFarmPayload,
  FarmListItem,
  FarmDetailsDto,
  AgentDashboard,
  AgentWalletsResponse,
  CreateAgentWalletPayload,
} from "./type";

// get memberships
export const getMemberships = async (params: {
  businessCode: string;
  search?: string;
}) => {
  const response = await API.get<ApiResponse<Membership[]>>(
    `/api/v2/agent/memberships?businessCode=${params.businessCode}&searchParam=${params.search}`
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

// get membership types (shared for agent membership creation)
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
  search?: string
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
    search: params.search ?? '',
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
}): Promise<ApiResponse<FarmDetailsDto | null>> => {
  const searchParams = new URLSearchParams({
    businessCode: params.businessCode,
    farmId: params.farmId,
  });
  const response = await API.get<ApiResponse<FarmDetailsDto | null>>(
    `/api/v2/farms/details?${searchParams.toString()}`
  );
  return response.data;
};

// get farmer farms list
export const getFarmerFarm = async (params: {
  businessCode: string;
  farmerId: string;
}): Promise<ApiResponse<FarmListItem[] | null>> => {
  const response = await API.get<ApiResponse<FarmListItem[] | null>>(
    `/api/v2/farms/by-farmer?businessCode=${params.businessCode}&farmerId=${params.farmerId}`
  );
  return response.data;
};

/**
 * Normalizes a `getFarmerFarm` / farms-by-farmer envelope into a farm list.
 * Handles `data: null` ("No record found") without throwing.
 *
 * @param response - API envelope from getFarmerFarm
 * @returns Farm list, or empty array when no records / unexpected shape
 */
export const normalizeFarmerFarmList = (
  response: ApiResponse<FarmListItem[] | null> | null | undefined,
): FarmListItem[] => {
  const data = response?.data;
  if (Array.isArray(data)) {
    return data;
  }
  if (data != null && typeof data === 'object' && Array.isArray((data as { data?: FarmListItem[] }).data)) {
    return (data as { data: FarmListItem[] }).data;
  }
  return [];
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

export const agentWallets = async (params: {
  businessCode: string;
}): Promise<AgentWalletsResponse> => {
  const env = import.meta.env.VITE_DEMO as string;
  const response = await API.get<AgentWalletsResponse>(
    `/api/v2/farmer/wallets?businessCode=${params.businessCode}&env=${env}` //!temp: switch to agent api when ready
  );
  return response.data;
};

// export const fetchWalletProviders = async (params: { 
//   businessCode: string 
// }): Promise<WalletProviders[]> => {
//   const response = await API.get<WalletProvidersResponse>(
//     `/api/lov/wallet/provider?businessCode=${encodeURIComponent(params.businessCode)}`
//   );
//   const list = response.data.data;
//   return Array.isArray(list) ? list : [];
// };

export const agentWalletSummary = async (params: {
  businessCode: string;
  organizationCode: string;
  userId: string;
}) => {
  const env = import.meta.env.VITE_DEMO as string;
  const response = await API.get<ApiResponse<any>>(
    `/api/v2/farmer/wallet-summary?businessCode=${params.businessCode}&organizationCode=${params.organizationCode}&userId=${params.userId}&env=${env}` //!temp: switch to agent api when ready
  );
  return response.data;
};

export const createAgentWallet = async (
  params: {
    businessCode: string;
    organizationCode: string;
    userId: string;
  }, 
  payload: CreateAgentWalletPayload
) => {
  const env = import.meta.env.VITE_DEMO as string;
  const response = await API.post<ApiResponse<unknown>>(
    `/api/v2/farmer/create-wallet?businessCode=${params.businessCode}&organizationCode=${params.organizationCode}&userId=${params.userId}&env=${env}`, //!temp: switch to agent api when ready
    payload
  );
  return response.data;
};

// Export agentManagementApis object for backward compatibility
export const agentManagementApis = {
  farmersByAgent,
  addFarm,
  getFarmDetails,
  getFarmerFarm,
  normalizeFarmerFarmList,
  getAllFarmsByAgent,
  agentWallets,
  // fetchWalletProviders,
  agentWalletSummary,
  createAgentWallet,
};