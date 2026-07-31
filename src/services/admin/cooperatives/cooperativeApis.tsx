/* eslint-disable @typescript-eslint/no-explicit-any */
import { API } from "../../../config";
import { ApiResponse } from "../warehouses/types";

import { FarmPlotDetails } from "@/services/shared/type";

export const cooperativeApis = {
  getCooperatives: async (params: { businessCode: string }) => {
    const response = await API.get(
      `/api/business/cooperatives?businessCode=${params.businessCode}`
    );
    return response.data;
  },
    getCooperative: async (params: { businessCode: string, id: number }) => {
    const response = await API.get<ApiResponse<any>>(
      `/api/business/cooperative?businessCode=${params.businessCode}&cooperativeId=${params.id}`
    );
    return response.data;
  },
  getPlotDetails: async (params: {
    businessCode: string;
    pageNumber: number;
    pageSize: number;
  }) => {
    const response = await API.get<ApiResponse<FarmPlotDetails[]>>(
      `/api/farm/activities/cooperative-plot-details?businessCode=${params.businessCode}&pageNumber=${params.pageNumber}&pageSize=${params.pageSize}`
    );
    return response;
  },

  unflagFarm: async (params: {
    businessCode: string;
    userId: string;
    farmId: number;
  }) => {
    const response = await API.put<ApiResponse<boolean>>(
      `/api/farm/activities/unflag-farm/${params.farmId}?businessCode=${params.businessCode}&userId=${params.userId}`
    );
    return response;
  },
};

export default cooperativeApis;
