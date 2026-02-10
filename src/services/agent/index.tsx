/* eslint-disable @typescript-eslint/no-explicit-any */
import { API } from "../../config";
import { WarehouseDataResponse } from "../admin/overview/types";
import {
  ApiResponse,
} from "../admin/warehouses/types";
import { FarmerProfileDto, FarmerProfileResponse } from "../shared/type";

import {
  UploadFarmerImageRequest,
  UpdateFarmerLocation,
  SubscriptionInterestRequest,
  SubscriptionInteresResponse,
  MarketDataLog,
  FarmersResponse,

  AgentDashboard,
  Membership,
  CreateMembershipPayload,
} from "./type";
export const agentManagementApis = {
  getWarehouseStockData: async (params: {
    businessCode: string;
  }) => {
    const response = await API.get<WarehouseDataResponse>(
      `api/business/agent/warehouse/stocks/summary?businessCode=${params.businessCode}`
    );
    return response.data;
  },
  cooperativeByAgent: async (params: {
    pageSize: number;
    pageNumber: number;
    agentId: string;
  }) => {
    const response = await API.get(
      `/api/business/cooperatives-byagent?pageSize=${params.pageSize}&pageNumber=${params.pageNumber}`
    );
    return response.data;
  },
  // get farmers by cooperative
  farmersByCooperative: async (params: {
    pageSize: number;
    pageNumber: number;
    cooperativeId: number;
  }) => {
    const response = await API.get(
      `/api/business/farmers-bycooperative?pageSize=${params.pageSize}&pageNumber=${params.pageNumber}&cooperativeId=${params.cooperativeId}`
    );
    return response.data;
  },
  // get farmers by agent
  farmersByAgent: async (params: {
    pageSize: number;
    pageNumber: number;
    userId: string;
    businessCode: string;
    startDate: string;
    endDate: string;
    state: string;
    mappingStatus: string;
    cooperativeStatus: string;
  }) => {
    const response : ApiResponse<FarmersResponse> = await API.get(
      `/api/v2/agent/farmers?pageSize=${params.pageSize}&pageNumber=${params.pageNumber}&userId=${params.userId}&businessCode=${params.businessCode}
      &startDate=${params.startDate}&endDate=${params.endDate}&state=${params.state}&mappingStatus=${params.mappingStatus}&cooperativeStatus=${params.cooperativeStatus}`
    );
    return response.data;
  },
  createCooperative: async (params: any, payloads: any) => {
    const response = await API.post(
      `/api/business/register?userType=Cooperative&roleName=Cooperative&businessCode=${params.businessCode}&subAccountType=Cooperative&env=${params.env}`,
      {
        ...payloads,
      }
    );
    return response.data;
  },
  // create farmer with params and payloads
  createFarmer: async (params: any, payloads: any) => {
    const response = await API.post(
      `/api/business/register?userType=Farmer&roleName=Farmer&businessCode=${params.businessCode}&subAccountType=Farmer&env=${params.env}&cooperativeId=${params.cooperativeId}`,
      {
        ...payloads,
      }
    );
    return response.data;
  },
  // upload farmer image
  uploadFarmerImage: async (params: {
    businessCode: string;
  }, payloads: FormData) => {
    const response: UploadFarmerImageRequest = await API.post(
      `/api/Business/upload-image?businessCode=${params.businessCode}`,
      payloads,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      }
    );
    return response.data;
  },

  // update farmer location
  updateFarmerLocation: async (params: {
    businessCode: string;
  }, payloads: UpdateFarmerLocation) => {
    const response = await API.post(
      `/api/farm/activities/update-plot-details?businessCode=${params.businessCode}`,
      payloads
    );
    return response.data;
  },

  //input subscription by agen ..subscription-interests-byagen
  subscriptionByAgent: async (params: {
    businessCode: string;
    env: string;
    pageNumber: number;
    pageSize: number;
  }) => {
    const response = await API.get<ApiResponse<any>>(
      `/api/InputFinancingManagement/subscription-interests-byagent?businessCode=${params.businessCode}&env=${params.env}&pageNumber=${params.pageNumber}&pageSize=${params.pageSize}`
    );
    return response.data;
  },

  subscriptionByCooperative: async (params: {
    businessCode: string;
    env: string;
    pageNumber: number;
    pageSize: number;
  }) => {
    const response = await API.get<ApiResponse<any>>(
      `/api/InputFinancingManagement/subscription-interests-bycooperative?businessCode=${params.businessCode}&env=${params.env}&pageNumber=${params.pageNumber}&pageSize=${params.pageSize}`
    );
    return response.data;
  },
//
  fetchPaymentSlip: async (
    params: { businessCode: string; env: string },
    payloads: SubscriptionInterestRequest
  ) => {
    const response = await API.post<SubscriptionInteresResponse>(
      `/api/InputFinancingManagement/retrieve-bundle-payment-slip?businessCode=${params.businessCode}&env=${params.env}`,
      {
        ...payloads,
      }
    );
    return response.data;
  },
  logSubscriptionInterest: async (
    params: { businessCode: string; env: string },
    payloads: SubscriptionInterestRequest
  ) => {
    const response = await API.post<SubscriptionInteresResponse>(
      `/api/InputFinancingManagement/indicate-interest?businessCode=${params.businessCode}&env=${params.env}`,
      {
        ...payloads,
      }
    );
    return response.data;
  },

  confirmPayment: async (
    params: { businessCode: string; env: string },
    payloads: any
  ) => {
    const response = await API.post<any>(
      `/api/InputFinancingManagement/confirm-equity-payment?businessCode=${params.businessCode}&env=${params.env}`,
      {
        ...payloads,
      }
    );
    return response.data;
  },








  retrieveLogTransactionByFarmer: async (params: {
    businessCode: string;
    farmerId: number;
    pageNumber: number;
    pageSize: number;
  }) => {
    const response = await API.get<ApiResponse<MarketDataLog[]>>(
      `/api/FarmerTransactionManagement/farmer-transaction?farmerId=${params.farmerId}&businessCode=${params.businessCode}&pageNumber=${params.pageNumber}&pageSize=${params.pageNumber}`
    );
    return response;
  },
  confirmRepayment: async (
    params: {
      businessCode: string;
      env: string;
      userId: string;
      bundleInterestid: number;
    },
    payloads: any
  ) => {
    const response = await API.post<any>(
      `/api/InputFinancingManagement/save-repayment?businessCode=${params.businessCode}&env=${params.env}&userId=${params.userId}&subscribedBundleId=${params.bundleInterestid}`,
      {
        ...payloads,
      }
    );
    return response.data;
  },
};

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
}, payloads: CreateMembershipPayload) => {
  const response = await API.post(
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
}) => {
  const response = await API.get<ApiResponse<any>>(
    `/api/v2/memberships/dashboard?businessCode=${params.businessCode}&userId=${params.userId}`
  );
  return response.data;
}

// get farmers by membership
export const getFarmersByMembership = async (params: {
  businessCode: string;
  userId: string;
  pageNumber: number;
  pageSize: number;
}) => {
  const response = await API.get<ApiResponse<any>>(
    `/api/v2/memberships/farmers?businessCode=${params.businessCode}&userId=${params.userId}&pageNumber=${params.pageNumber}&pageSize=${params.pageSize}`
  );
  return response.data;
}

// assign farmer to membership
export const assignFarmerToMembership = async (params: {
  businessCode: string;
  cooperativeIds: string[];
  Id: number;
}) => {
  const response = await API.post(
    `/api/v2/account/assign-cooperatives-to-farmer?businessCode=${params.businessCode}&cooperativeIds=${params.cooperativeIds}&id=${params.Id}`
  );
  return response.data;
}

// remove farmer from membership
export const removeFarmerFromMembership = async (params: {
  businessCode: string;
  cooperativeId: number;
  farmerId: string;
}) => {
  const response = await API.post(
    `/api/v2/profile/remove-farmer-from-cooperative?businessCode=${params.businessCode}&id=${params.cooperativeId}&userId=${params.farmerId}`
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
}) => {
  const response = await API.put(
    `/api/v2/profile/update-farmer-profile?businessCode=${params.businessCode}&userId=${params.farmerId}`,
    params.payload || {}
  );
  return response.data;
}

// upload farmer live image 
export const uploadFarmerLiveImage = async (params: {
  businessCode: string;
  farmerId: string;
  userType?: string;
}, payload: FormData) => {
  const userType = params.userType || 'Farmer';
  const response = await API.post(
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
}, payload: FormData) => {
  const response = await API.post(
    `/api/v2/account/bulk-onboard?businessCode=${params.businessCode}&userType=${params.userType}`,
    payload,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    }
  );
  return response.data;
}
