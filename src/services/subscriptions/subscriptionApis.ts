/* eslint-disable @typescript-eslint/no-explicit-any */
import { API } from "../../config";
import { ApiResponse } from "../admin/warehouses/types";
import { SubscriptionInterests } from "./types";

export const subscriptionApis = {



  disbursement: async (params: { businessCode: string, env: string,   pageNumber: number,
    pageSize: number }) => {
    const response = await API.get<ApiResponse<any>>(
      `/api/InputFinancingManagement/business-disbursement?businessCode=${params.businessCode}&env=${params.env}&pageNumber=${params.pageNumber}&pageSize=${params.pageSize}`
    );
    return response.data;
  },
  // get input interest subscriptions
  getSubscriptionRequests:  async (params: { businessCode: string, env: string,   pageNumber: number,
    pageSize: number }) => {
    const response = await API.get<ApiResponse<any>>(
      `/api/InputFinancingManagement/subscription-interests?businessCode=${params.businessCode}&env=${params.env}&pageNumber=${params.pageNumber}&pageSize=${params.pageSize}`
    );
    return response.data;
  },
  subscriptionReceipt:  async (params: {businessCode: string, env:string}, payloads: any) => {
    const response = await API.post<any>(
      `/api/InputFinancingManagement/subscription-receipt?businessCode=${params.businessCode}&env=${params.env}`,
      {
        ...payloads,
      }
    );
    return response.data;
  },
  

  approveDisbursement: async (
     params: { businessCode: string, env: string },
        formData: SubscriptionInterests
      ) => {
        const response = await API.post<any>(
          `api/InputFinancingManagement/approve-disbursement?businessCode=${params.businessCode}&env=${params.env}`,
          {
            ...formData,
          }
        );
        return response.data;
      },
  
};

export default subscriptionApis;
