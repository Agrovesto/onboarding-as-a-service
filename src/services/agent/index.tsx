/* eslint-disable @typescript-eslint/no-explicit-any */
import { API } from "../../config";
import { WarehouseDataResponse } from "../admin/overview/types";
import {
  ApiResponse,
  WarehouseInventoryResponse,
  WarehouseResponse,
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
} from "./type";
export const agentManagementApis = {
  getWarehouseStockData: async (params: any) => {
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
  uploadFarmerImage: async (params: any, payloads: FormData) => {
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
  updateFarmerLocation: async (params: any, payloads: UpdateFarmerLocation) => {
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

  subscriptionByAgentForDistribution: async (params: {
    businessCode: string;
    env: string;
  }) => {
    const response = await API.get(
      `/api/InputFinancingManagement/paidsubscription-interests-byagent?businessCode=${params.businessCode}&env=${params.env}`
    );
    return response.data;
  },

  disbursement: async (params: {
    businessCode: string;
    env: string;
    pageNumber: number;
    pageSize: number;
  }) => {
    const response = await API.get<ApiResponse<any>>(
      `/api/InputFinancingManagement/agent-disbursement?businessCode=${params.businessCode}&env=${params.env}&pageNumber=${params.pageNumber}&pageSize=${params.pageSize}`
    );
    return response.data;
  },

  confirmDisbursement: async (
    params: { businessCode: string; env: string },
    payloads: FormData
  ) => {
    const response = await API.post<any>(
      `/api/InputFinancingManagement/confirm-disbursement?businessCode=${params.businessCode}&env=${params.env}`,
      payloads,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      }
    );
    return response.data;
  },

  warehouseBundles: async (params: {
    businessCode: string;
    pageNumber: number;
    pageSize: number;
  }) => {
    const response = await API.get<any>(
      `api/warehouse-management/bundles/warehouse-manager?businessCode=${params.businessCode}&pageNumber=${params.pageNumber}&pageSize=${params.pageSize}`
    );
    return response.data;
  },
  getWarehouses: async (params: {
    pageSize: number;
    pageNumber: number;
    businessCode: string;
  }) => {
    const response = await API.get<WarehouseResponse>(
      `api/warehouse-management/warehouse/by-agent?businessCode=${params.businessCode}`,
      {
        params,
      }
    );
    return response.data;
  },

  getWarehouseInventory: async (params: {
    businessCode: string;
    warehouseId: string;
  }) => {
    const response = await API.get<WarehouseInventoryResponse>(
      `api/warehouse-management/inputs-by-warehouse?warehouseId=${params.warehouseId}&businessCode=${params.businessCode}`
    );
    return response.data;
  },

  receiveWarehouseInventory: async (
    params: {
      businessCode: string;
      warehouseId: string;
    },
    payload: any
  ) => {
    const response: WarehouseInventoryResponse = await API.post(
      `/api/warehouse-management/receive-warehouse-input?warehouseId=${params.warehouseId}&businessCode=${params.businessCode}`,
      payload
    );
    return response;
  },

  logTransaction: async (
    params: {
      businessCode: string;
      farmerId: number;
    },
    payloads: MarketDataLog[]
  ) => {
    const response = await API.post(
      `/api/FarmerTransactionManagement/record-sales?farmerId=${params.farmerId}&businessCode=${params.businessCode}`,
      {
        request: payloads,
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