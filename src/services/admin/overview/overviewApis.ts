 
import { API } from "../../../config";

import { BundleSubscriptionResponse, InputTransitTrackerResponse, OverviewSummaryResponse, WarehouseDataResponse } from "./types";

import { buildQuery } from "@/utils/functions/queryBuilder";

export const overviewApis = {
getOverviewSummary: async (params: {
  businessCode: string;
  organizationCode?: string;
  userId?: string;
}) => {
  const query = buildQuery(params);

  const response = await API.get<OverviewSummaryResponse>(
    `api/business/users/summary?${query}`
  );

  return response.data;
},



getSubscriberSummary: async (params: any) => {

  const response = await API.get(
    `api/business/bundle-subscription/summary?businessCode=${params.businessCode}`
  );
  return response.data;
},

getWarehouseLogisticTracker: async (params: any) => {
  const response = await API.get<InputTransitTrackerResponse>(`api/business/warehouse/input-disbursement/summary?businessCode=${params.businessCode}`);
  return response.data;
},

getWarehouseStockData: async (params: any) => {
  const response = await API.get<WarehouseDataResponse>(`api/business/warehouse/stocks/summary?businessCode=${params.businessCode}`);
  return response.data;
},
getBundleSubscription: async (params: any) => {
  const response = await API.get<BundleSubscriptionResponse>(`api/business/bundle-subscription-interest/analysis?businessCode=${params.businessCode}`);
  return response.data;
},
//
};

export default overviewApis;
