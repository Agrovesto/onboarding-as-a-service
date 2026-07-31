/* eslint-disable @typescript-eslint/no-explicit-any */
import { API } from "../../../config";
import { ApiResponse } from "../warehouses/types";

import {
  BusinessWorkerModelResponse,
  OrganizationConfig,
  Scheme,
  WalletProviders,
  WalletProvidersParameter,
} from "./types";

export const settingsApis = {
  getWalletProviders: async () => {
    const response = await API.get<ApiResponse<WalletProviders[]>>(
      `/api/admin/wallets`
    );
    return response.data;
  },
  getWalletProviderParameters: async (id: number, env: string) => {
    const response = await API.get<ApiResponse<WalletProvidersParameter[]>>(
      `/api/admin/wallet/parameters/${id}/${env}`
    );
    return response.data;
  },
  getWalletProviderParameterById: async (id: number) => {
    const response = await API.get<ApiResponse<WalletProvidersParameter>>(
      `/api/admin/wallet/parameter/${id}`
    );
    return response.data;
  },
  updateWalletProviderParameter: async (id: number, payloads: any) => {
    console.log("Updating parameter id:", id, "with payload:", payloads);
    const response = await API.put(`/api/admin/wallet/parameters`, {
      ...payloads,
    });
    return response.data;
  },
  EditWalletParameterValue: async (id: number, payloads: any) => {
    console.log("Updating parameter id:", id, "with payload:", payloads);
    const response = await API.post(`/api/admin/wallet/parameter/edit`, {
      ...payloads,
    });
    return response.data;
  },
  createWalletProviderParameter: async (payloads: any) => {
    const response = await API.post(`/api/admin/wallet/parameters`, {
      ...payloads,
    });
    return response.data;
  },
  createWalletProvider: async (payloads: any) => {
    const response = await API.post(`/api/admin/wallet`, {
      ...payloads,
    });
    return response.data;
  },
  toggleWalletProviderStatus: async (id: number, status: number) => {
    const activate = status === 1 ? "deactivate" : "activate";
    const response = await API.put(`/api/admin/wallet/${id}/${activate}`);
    return response.data;
  },
  getWalletProviderById: async (id: number) => {
    const response = await API.get<ApiResponse<WalletProviders>>(
      `/api/admin/wallets/${id}`
    );
    return response.data;
  },
  retreieveUserWallet: async (params: any) => {
    const response = await API.get<ApiResponse<Scheme[]>>(
      `/api/settings/retrieve-wallet?businessCode=${params.businessCode}&userId=${params.userId}&env=${params.env}`
    );
    return response.data;
  },
  createFarmerWallet: async (params: any, payloads: any) => {
    const response = await API.post(
      `api/settings/wallet-setup?businessCode=${params.businessCode}&userId=${params.userId}&env=${params.env}`,
      {
        ...payloads,
      }
    );
    return response.data;
  },
  getWalletBalance: async (params: {
    businessCode: string;
    userId: string;
  }) => {
    const response = await API.get<ApiResponse<any>>(
      `api/settings/wallet-balance?businessCode=${params.businessCode}&userId=${params.userId}`
    );
    return response.data;
  },

  getOrgConfig: async () => {
    const response = await API.get<ApiResponse<OrganizationConfig>>(
      `/api/settings/orgConfig`
    );
    return response.data;
  },
  submitOrgConfig: async (payloads: any) => {
    const response = await API.post(`api/settings/orgConfig`, {
      ...payloads,
    });
    return response.data;
  },
  createFinancingScheme: async (params: any, payloads: any) => {
    const response = await API.post(
      `api/input-scheme/create-scheme?businessCode=${params.businessCode}`,
      {
        ...payloads,
      }
    );
    return response.data;
  },
  logInputSubscription: async (params: any, payloads: any) => {
    const response = await API.post(
      `api/input-scheme/log-subscription?businessCode=${params.businessCode}`,
      {
        ...payloads,
      }
    );
    return response.data;
  },
  getSubscriptions: async (params: any) => {
    const response = await API.get<ApiResponse<any[]>>(
      `/api/input-scheme/subscriptions?businessCode=${params.businessCode}&status=${params.status}`
    );
    return response.data;
  },
  getInputSchemes: async (params: any) => {
    const response = await API.get<ApiResponse<Scheme[]>>(
      `/api/input-scheme/all?businessCode=${params.businessCode}`
    );
    return response.data;
  },
  getInputScheme: async (params: any) => {
    const response = await API.get<ApiResponse<Scheme>>(
      `/api/input-scheme/single?businessCode=${params.businessCode}&id=${params.id}`
    );
    return response.data;
  },
  deleteInputScheme: async (params: any) => {
    const response = await API.delete<ApiResponse<Scheme[]>>(
      `/api/input-scheme/delete-scheme?businessCode=${params.businessCode}&id=${params.id}`
    );
    return response.data;
  },
  updateInputScheme: async (params: any, payloads: any) => {
    const response = await API.put<ApiResponse<Scheme[]>>(
      `/api/input-scheme/update-scheme?businessCode=${params.businessCode}&id=${params.id}`,
      {
        ...payloads,
      }
    );
    return response.data;
  },
  //api/input-scheme/create-scheme
  getBusinessWorker: async (params: { businessCode: string }) => {
    const response = await API.get<BusinessWorkerModelResponse>(
      `api/Business/staffs?businessCode=${params.businessCode}`
    );
    return response.data;
  },
  getBusinessRoles: async () => {
    const response = await API.get<any>(`api/role/roles/business`);
    return response.data;
  },

  createBusinessWorker: async (params: any, payloads: any) => {
    const response = await API.post(
      `api/Business/create-staff?defaultPassword=${params.defaultPassword}&roleName=${params.roleName}`,
      {
        ...payloads,
      }
    );
    return response.data;
  },

  updateBusinessProfile: async (params: any, payloads: any) => {
    const response = await API.post(
      `api/Business/update-profile?Env=${params.env}`,
      {
        ...payloads,
      }
    );
    return response.data;
  },

  onboardOrganization: async (params: any, payloads: any) => {
    const response = await API.post(
      `api/Business/register-organization?userType=Organization&roleName=Organization&businessCode=${params.businessCode}&subAccountType=Organization&env=${params.env}`,
      {
        ...payloads,
      }
    );
    return response.data;
  },
  //
  getOrganizations: async (params: any) => {
    const response = await API.get<any>(
      `api/Business/registered-organizations?businessCode=${params.businessCode}`
    );
    return response.data;
  },
};

export default settingsApis;
