/* eslint-disable @typescript-eslint/no-explicit-any */
import { API } from "../../../config";
import { ApiResponse } from "../warehouses/types";

import { FarmersResponse, FarmResponse } from "./types";

import { MarketDataLog, UpdateFarmerLocation } from "@/services/agent/type";
import { ActivityLogDto } from "@/services/shared/mandetype";

export const farmerApis = {
  getFarmerDetailwithImage: async (params: {
    businessCode: string;
    env: string;
    imageKey: string;
    userId: string;
  }) => {
    const response = await API.get<ApiResponse<any>>(
      `/api/Business/farmer-image/${params.imageKey}?businessCode=${params.businessCode}&env=${params.env}&userId=${params.userId}`
    );
    return response.data;
  },
  // get farmers
  getFarmers: async (params: any) => {
    const response = await API.get<FarmersResponse>(
      `/api/business/farmers?pageSize=${params.pageSize}&pageNumber=${params.pageNumber}&businessCode=${params.businessCode}`
    );
    return response.data;
  },
  getFarmDetails: async (params: any) => {
    const response = await API.get<FarmResponse>(
      `/api/farm/activities/plot-details?farmerId=${params}`
    );
    return response.data;
  },

  getFarmerMandELog: async (params: any) =>{
    const response = await API.get<ApiResponse<ActivityLogDto[]>>(
      `/api/m-and-e-activity-types/logs?businessCode=${params.businessCode}`);
      return response.data;
  },


  assignFarmer: async (params: any) => {
    const response = await API.post(
      `/api/business/assign-farmer-to-cooperative?farmerId=${params.farmerId}&cooperativeId=${params.cooperativeId}`
    );
    return response.data;
  },

  createFarmer: async (params: any, payloads: any) => {
    const response = await API.post(
      `/api/business/register?userType=Farmer&roleName=Farmer&businessCode=${params.businessCode}&subAccountType=Farmer&env=${params.env}&cooperativeId=${params.cooperativeId}`,
      {
        ...payloads,
      }
    );
    return response.data;
  },

  getFarmerTransactionLogs: async (params: {
    businessCode: string;
    pageNumber: number;
    pageSize: number;
  }) => {
    const response = await API.get<ApiResponse<MarketDataLog[]>>(
      `/api/FarmerTransactionManagement/farmer-all-transaction-by-business?businessCode=${params.businessCode}&pageNumber=${params.pageNumber}&pageSize=${params.pageSize}`
    );
    return response;
  },

  updateFarmerLocation: async (params: any, payloads: UpdateFarmerLocation) => {
    const response = await API.post(
      `/api/farm/activities/farm-plot-details?businessCode=${params.businessCode}`,
      payloads
    );
    return response.data;
  },
};

export default farmerApis;
