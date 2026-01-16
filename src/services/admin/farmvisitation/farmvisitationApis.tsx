/* eslint-disable @typescript-eslint/no-explicit-any */
import { FarmPlotDetails } from "@/services/shared/type";
import { API } from "../../../config";
import { ApiResponse } from "../warehouses/types";
import {
  VisitationLogRequest,
  VisitationLogResponse,
  VisitationTypeRequest,
  VisitationTypeResponse,
} from "./types";

export const farmvisitationApis = {
  plotFarm: async (params: any, payloads: any) => {
    const response = await API.post(
      `/api/farm/activities/create-farm-map?businessCode=${params.businessCode}`,
      payloads
    );
    return response.data;
  },
  fetchCooperativeFarm: async (params: {
    businessCode: string;
    cooperativeId: number;
  }) => {
    const response = await API.get<ApiResponse<any>>(
      `api/farm/activities/cooperatives-farm-map?businessCode=${params.businessCode}&cooperativeId=${params.cooperativeId}`
    );
    return response.data;
  },

  getVisitationTypes: async (params: { businessCode: string }) => {
    const response = await API.get<VisitationTypeResponse>(
      `api/farm/activities/activity-types?businessCode=${params.businessCode}`
    );
    return response.data;
  },
  createType: async (
    params: { businessCode: string },
    formData: VisitationTypeRequest
  ) => {
    const response: VisitationTypeResponse = await API.post(
      `api/farm/activities/create-activity-type?businessCode=${params.businessCode}`,
      formData
    );
    return response;
  },

  logVisitation: async (
    params: { businessCode: string },
    formData: VisitationLogRequest
  ) => {
    const response: VisitationLogResponse = await API.post(
      `api/farm/activities/log-activity?businessCode=${params.businessCode}`,
      formData
    );
    return response;
  },

  getVisitationLogs: async (params: { businessCode: string }) => {
    const response = await API.get<VisitationLogResponse>(
      `api/farm/activities/business-visitation-logs?businessCode=${params.businessCode}`
    );
    return response.data;
  },

  getVisitationLogByType: async (params: {
    id: number;
    businessCode: string;
  }) => {
    const response = await API.get<VisitationLogResponse>(
      `api/farm/activities/business-visitation-logs-by-type/${params.id}?businessCode=${params.businessCode}`
    );
    return response.data;
  },

  getVisitationLogByCooperative: async (params: {
    businessCode: string;
    cooperativeId: number;
  }) => {
    const response = await API.get<VisitationLogResponse>(
      `api/farm/activities/business-visitation-logs-by-cooperative?businessCode=${params.businessCode}&CooperativeId=${params.cooperativeId}`
    );
    return response.data;
  },

  getVisitationLogByAgent: async (params: {
    businessCode: string;
    userId?: string;
  }) => {
    const response = await API.get<VisitationLogResponse>(
      `api/farm/activities/business-visitation-logs-by-agent?businessCode=${params.businessCode}`
    );
    return response.data;
  },

  getVisitationLogByFarmer: async (params: {
    businessCode: string;
    userId?: string;
  }) => {
    const response = await API.get<VisitationLogResponse>(
      `api/farm/activities/visitation-logs-by-farmer?businessCode=${params.businessCode}`
    );
    return response.data;
  },

  getPlotDetails: async (params: {
    businessCode: string;
    pageNumber: number;
    pageSize: number;
  }) => {
    const response = await API.get<ApiResponse<FarmPlotDetails[]>>(
      `/api/farm/activities/business-plot-details?businessCode=${params.businessCode}&pageNumber=${params.pageNumber}&pageSize=${params.pageSize}`
    );
    return response;
  },
  getPlotAuditTrail: async (params: {
    plotId: number;
    businessCode: string;
  }) => {
    const response = await API.get<ApiResponse<any[]>>(
      `/api/farm/activities/plot-audit/${params.plotId}?businessCode=${params.businessCode}`
    );
    return response;
  },
};

export default farmvisitationApis;
