/* eslint-disable @typescript-eslint/no-explicit-any */
import { API } from "@/config";
import {
  BankResponse,
  CitiesResponse,
  StatesResponse,
  WardResponse,
} from "../admin/agents/types";
import { ApiResponse } from "../admin/warehouses/types";
import { FarmerCredit, FarmerDetailDto } from "./type";

export const sharedApis = {
  // get banks
  payout: async (params: any, payloads: any) => {
    const response = await API.post<ApiResponse<any>>(
      `/api/payout/withdraw?businessCode=${params.businessCode}&env=${params.env}`,
      {
        ...payloads,
      }
    );
    return response.data;
  },
  nameEnquiry: async (params: {
    env: string;
    accountNumber: string;
    bankCode: string;
  }) => {
    const response = await API.get<ApiResponse<any>>(
      `api/lov/resolve-user-account/${params.accountNumber}/${params.bankCode}?env=${params.env}`
    );
    return response.data;
  },

  nin: async (params: { nin: string }) => {
    const response = await API.get<ApiResponse<any>>(
      `api/lov/nin/${params.nin}`
    );
    return response.data;
  },
  userProfile: async (params: { userId: string }) => {
    const response = await API.get<ApiResponse<any>>(
      `api/business/user-profile?userId=${params.userId}`
    );
    return response.data;
  },
  farmerDashboard: async (params: {
    userId: string;
    businessCode: string;
    startDate: string;
    endDate: string;
  }) => {
    const response = await API.get<ApiResponse<any>>(
      `api/report/farmer-dashboard?userId=${params.userId}&businessCode=${params.businessCode}&startDate=${params.startDate}&endDate=${params.endDate}`
    );
    return response.data;
  },
  getBanks: async () => {
    const response = await API.get<BankResponse>(
      `/api/lov/banks?env=${import.meta.env.VITE_ENV}`
    );
    return response.data;
  },
  getUserWallet: async (params: {
    env: string;
    userId: string;
    businessCode: string;
  }) => {
    const response = await API.get<ApiResponse<any>>(
      `api/business/wallet-details?env=${params.env}&userId=${params.userId}&businessCode=${params.businessCode}`
    );
    return response;
  },
  getStates: async () => {
    const response = await API.get<StatesResponse>(`/api/lov/states`);
    return response.data;
  },

  getCities: async (params: number) => {
    const response = await API.get<CitiesResponse>(`/api/lov/lga/${params}`);
    return response.data;
  },
  getWards: async (params: number) => {
    const response = await API.get<WardResponse>(`/api/lov/wards/${params}`);
    return response.data;
  },
  // signUp: async (params: any, payloads: any) => {
  //   const response = await API.post(
  //     `/api/business/register?userType=${params.roleName}&roleName=${params.roleName}&businessCode=${params.businessCode}&subAccountType=${params.roleName}&env=${params.env}&organizationCode=${params.orgCode || ""}&userId=${params.userId || ""}`,
  //     {
  //       ...payloads,
  //     }
  //   );
  //   return response.data;
  // },
  signUp: async (params: any, payloads: any) => {
    const query = new URLSearchParams({
      userType: params.roleName,
      roleName: params.roleName,
      businessCode: params.businessCode,
      subAccountType: params.roleName,
      env: params.env,
    });

    // Add referral parameters ONLY if present
    if (params.orgCode) query.append("organizationCode", params.orgCode);
    if (params.userId) query.append("userId", params.userId);

    const response = await API.post(
      `/api/business/register?${query.toString()}`,
      payloads
    );

    return response.data;
  },

  farmerDetail: async (params?: { userId?: string }) => {
    const query = params?.userId ? `?userId=${params.userId}` : "";
    const response = await API.get<ApiResponse<FarmerDetailDto>>(
      `/api/business/farmer-detail${query}`
    );
    return response.data;
  },

  creditScore: async (params: any) => {
    const response = await API.get<ApiResponse<FarmerCredit[]>>(
      `/api/InputFinancingManagement/credit-score?businessCode=${params.businessCode}`
    );
    return response.data;
  },
  //FarmerCredit
};
