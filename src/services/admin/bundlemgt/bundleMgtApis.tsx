 
import { API } from "../../../config";

import { BundleMgtRequest, BundleMgtResponse } from "./types";

export const bundleMgtApis = {
  getBundles: async (params: { businessCode: string }) => {
    const response = await API.get<BundleMgtResponse>(
      `api/warehouse-management/bundles?businessCode=${params.businessCode}`
    );
    return response.data;
  },
  createBundles: async (
    params: { businessCode: string },
    formData: BundleMgtRequest
  ) => {
    const response: BundleMgtResponse = await API.post(
      `api/warehouse-management/bundle?businessCode=${params.businessCode}`,
      formData
    );
    return response;
  },
  updateEquity: async (
    params: { businessCode: string },
    formData: BundleMgtRequest
  ) => {
    const response: BundleMgtResponse = await API.post(
      `api/warehouse-management/bundle-equity?businessCode=${params.businessCode}`,
      formData
    );
    return response;
  },
};

export default bundleMgtApis;
