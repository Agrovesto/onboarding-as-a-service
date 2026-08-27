import { API } from "../../config";
import { ApiResponse } from "../admin/warehouses/types";
import { AddFarmPayload } from "../agent/type";

import { CreateFarmerWalletPayload, FarmerAgentsResponse, FarmerDashboardResponse, FarmerFarmDetailsResponse, FarmerFarmsResponse, FarmerMembershipDetailsResponse, FarmerMembershipsResponse, FarmerWalletsResponse, InputFinancingDashboardData, WalletProviders, WalletProvidersResponse } from "./type";

const resolveEnv = (env?: string) => env ?? (import.meta.env.VITE_DEMO as string | undefined) ?? '';

export const farmerApis = {
    farmerDashboard: async (params: {
        businessCode: string;
    }) => {
        const response = await API.get<ApiResponse<FarmerDashboardResponse>>(
            `/api/v2/farmer/dashboard?businessCode=${params.businessCode}`
        );
        return response.data;
    },
    farmerAgents: async (params: {
        businessCode: string;
    }) => {
        const response = await API.get<ApiResponse<FarmerAgentsResponse>>(
            `/api/v2/farmer/agents?businessCode=${params.businessCode}`
        );
        return response.data;
    },

    farmerMemberships: async (params: {
        businessCode: string;
        userId: string;
        filterBy: string;
        pageSize: number;
        pageNumber: number;
    }) => {
        const response = await API.get<ApiResponse<FarmerMembershipsResponse>>(
            `/api/v2/farmer/memberships?FilterBy=${params.filterBy}&UserId=${params.userId}&businessCode=${params.businessCode}&pageSize=${params.pageSize}&pageNumber=${params.pageNumber}`
        );
        return response.data;
    },

    farmerMembershipDetails: async (params: {
        businessCode: string;
        userId: string;
    }) => {
        const response = await API.get<ApiResponse<FarmerMembershipDetailsResponse>>(
            `/api/v2/farmer/membership-details?businessCode=${params.businessCode}&userId=${params.userId}`
        );
        return response.data;
    },

    farmerWallets: async (params: {
        businessCode: string;
    }) => {
        const env = import.meta.env.VITE_DEMO as string;
        const response = await API.get<FarmerWalletsResponse>(
            `/api/v2/farmer/wallets?businessCode=${params.businessCode}&env=${env}`
        );
        return response.data;
    },

    fetchWalletProviders: async (params: { businessCode: string }): Promise<WalletProviders[]> => {
        const response = await API.get<WalletProvidersResponse>(
            `/api/lov/wallet/provider?businessCode=${encodeURIComponent(params.businessCode)}`
        );
        const list = response.data.data;
        if (!Array.isArray(list)) return [];
        return list
            .map((row) => row.walletProvider)
            .filter((provider): provider is WalletProviders => provider != null);
    },

    farmerWalletSummary: async (params: {
        businessCode: string;
        organizationCode: string;
        userId: string;
    }) => {
        const env = import.meta.env.VITE_DEMO as string;
        const response = await API.get<ApiResponse<any>>(
            `/api/v2/farmer/wallet-summary?businessCode=${params.businessCode}&organizationCode=${params.organizationCode}&userId=${params.userId}&env=${env}`
        );
        return response.data;
    },

    createFarmerWallet: async (params: {
        businessCode: string;
        organizationCode: string;
        userId: string;
    }, payload: CreateFarmerWalletPayload) => {
        const env = import.meta.env.VITE_DEMO as string;
        const response = await API.post<ApiResponse<unknown>>(
            `/api/v2/farmer/create-wallet?businessCode=${params.businessCode}&organizationCode=${params.organizationCode}&userId=${params.userId}&env=${env}`,
            payload
        );
        return response.data;
    },

    getFarmerFarms: async (params: {
        businessCode: string;
    }) => {
        const response = await API.get<ApiResponse<FarmerFarmsResponse>>(
            `/api/v2/farmer/farms?businessCode=${params.businessCode}`
        );
        return response.data;
    },

    farmerFarmDetails: async (params: {
        businessCode: string;
        farmId: string;
    }) => {
        const response = await API.get<ApiResponse<FarmerFarmDetailsResponse>>(
            `/api/v2/farmer/farm-details?businessCode=${params.businessCode}&farmId=${params.farmId}`
        );
        return response.data;
    },


    farmerAddFarm: async (params: {
        businessCode: string;
        continueDraft: boolean; // true if continuing a draft farm, false if creating a new farm
        farmId: string;
    }, payload: AddFarmPayload) => {
        const query = new URLSearchParams({
            businessCode: params.businessCode,
            continueDraft: params.continueDraft.toString(),
        });
        if (params.farmId) query.set('farmId', params.farmId);
        const response = await API.post<ApiResponse<unknown>>(
            `/api/v2/farmer/add-farm?${query.toString()}`
            , payload,
            {
                headers: {
                    "Content-Type": "multipart/form-data",
                },
            }
        );
        return response.data;
    },

    
    getFarmerInputObligations: async (params: { businessCode: string, userId: string }) => {
        const response = await API.get<ApiResponse<any>>(
            `/api/v2/farmer/input-obligations?businessCode=${params.businessCode}&userId=${params.userId}`,
        );
        return response.data;
    },


    // Add this function to your API service object
    getInputFinancingDashboard: async ({
        businessCode,
        env = resolveEnv(),
    }: {
        businessCode: string;
        env?: string;
    }) => {
        const response = await API.get<ApiResponse<InputFinancingDashboardData>>(
            `/api/v2/input-financing/dashboard?businessCode=${encodeURIComponent(businessCode)}&env=${encodeURIComponent(env)}`
        );
        return response.data;
    },
    
};