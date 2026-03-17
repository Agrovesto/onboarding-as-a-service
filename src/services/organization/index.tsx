import { ApiResponse } from '../admin/warehouses/types';

import { OrganizationProfilePayload } from './type';

import { API } from '@/config';
import { getFarmDetails } from '@/services/agent';
import { FarmDetailsDto } from '@/services/agent/type';
import { sharedApis } from '@/services/shared';
import { FarmerDetailDto } from '@/services/shared/type';


export const getOrganizationFarmerDetails = async (params: {
  userId: string;
}): Promise<FarmerDetailDto> => {
  const response = await sharedApis.farmerDetail({ userId: params.userId });
  return response.data;
};

export const getOrganizationFarmDetails = async (params: {
  businessCode: string;
  farmId: string;
}): Promise<FarmDetailsDto> => {
  const response = await getFarmDetails(params);
  return response.data ?? response;
};

export const createOrganizationProfile = async (params: {
  businessCode: string;
  userId: string;
  userType: string;
}, payload: OrganizationProfilePayload): Promise<ApiResponse<unknown>> => {
  const response = await API.post<ApiResponse<unknown>>(
    `/api/v2/account/create-organization-profile?businessCode=${params.businessCode}&userId=${params.userId}&userType=${params.userType}&env=${import.meta.env.VITE_ENV}`
    , {
      ...payload,
    }
  );
  return response.data;
};