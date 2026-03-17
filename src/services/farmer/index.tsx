import { API } from "../../config";
import { ApiResponse } from "../admin/warehouses/types";

import { FarmerAgentsResponse, FarmerDashboardResponse, FarmerMembershipDetailsResponse, FarmerMembershipsResponse, FarmerWalletsResponse } from "./type";

export const farmerApis = {
    farmerDashboard: async (params: {
        businessCode: string;
    }) => {
        const response = await API.get<ApiResponse<FarmerDashboardResponse>>(
            `/api/farmer/dashboard?businessCode=${params.businessCode}`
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
        const response = await API.get<ApiResponse<FarmerWalletsResponse>>(
            `/api/v2/farmer/wallets?businessCode=${params.businessCode}&env=${import.meta.env.VITE_ENV}`
        );
        return response.data;
    },

    farmerWalletSummary: async (params: {
        businessCode: string;
        organizationCode: string;
        userId: string;
        env: string;
    }) => {
        const response = await API.get<ApiResponse<any>>(
            `/api/v2/farmer/wallet-summary?businessCode=${params.businessCode}&organizationCode=${params.organizationCode}&userId=${params.userId}&env=${params.env}`
        );
        return response.data;
    },

    createFarmerWallet: async (params: {
        businessCode: string;
        organizationCode: string;
        userId: string;
        id: string;
        env: string;
    }, payload: {
        walletProviderCode: string;
        isDefault: boolean;
    }) => {
        const response = await API.post<ApiResponse<any>>(
            `/api/v2/farmer/create-wallet?businessCode=${params.businessCode}&organizationCode=${params.organizationCode}&userId=${params.userId}&env=${params.env}`,
            payload
        );
        return response.data;
    },
};