/* eslint-disable @typescript-eslint/no-explicit-any */
import { API } from '../../config';
import { ApiResponse } from '../admin/warehouses/types';
import { CreateMembershipPayload } from '../agent/type';

import {
  LoginResponsePayload,
  UserPayload,
  ForgotPasswordPayloadTypes,
  ResetPasswordPayloadTypes,
  LoadBusinessResponsePayload,
  LoginPayloadTypes,
  OrganizationSignupTypes,
  CreateAccountPayloadTypes,
  CreateProfilePayloadTypes,
  VerifyOtpPayloadTypes,
  ResendOtpPayloadTypes,
  CreateAccountResponse,
  OrganizationOnboardingPayload,
  ChangePasswordPayload,
  ChangePinPayload,
} from './types';
//import { getLoginJsonHeaders } from "@/helperFunction";
export const authApis = {
  // login
  login: async (params: { businessCode: string }, payload: LoginPayloadTypes) => {
    const response = await API.post<LoginResponsePayload>(
      `/api/v2/account/login?businessCode=${params.businessCode}`,
      {
        ...payload,
      },
    );
    return response.data;
  },

  // load business
  loadBusiness: async (params: { businessCode: string, signage: string }) => {
    const response = await API.get<LoadBusinessResponsePayload>(
      `/api/auth/business?businessCode=${params.businessCode}&signage=${params.signage}`
    );
    return response.data;
  },

  // create account for all user types
  CreateAccount: async (params: { userType: string, businessCode: string }, payload: CreateAccountPayloadTypes) => {
    const response = await API.post<CreateAccountResponse>(
      `/api/v2/account/create-account?userType=${params.userType}&businessCode=${params.businessCode}`,
      { ...payload }
    );
    return response.data;
  },

  // create profile (payload is CreateProfilePayloadTypes for Farmer/Agent or CreateMembershipPayload for Membership)
  CreateProfile: async (
    params: {
      userType: string;
      userId: string;
      businessCode: string;
      cooperativeIds?: string[];
      agentIds?: string[];
    },
    payload: CreateProfilePayloadTypes | CreateMembershipPayload
  ) => {
    const query = new URLSearchParams({
      userType: params.userType,
      UserId: params.userId,
      businessCode: params.businessCode,
    });
    if (params.cooperativeIds?.length) {
      query.set('cooperativeIds', params.cooperativeIds.join(','));
    }
    if (params.agentIds?.length) {
      query.set('agentIds', params.agentIds.join(','));
    }
    const response = await API.post<ApiResponse<string>>(
      `/api/v2/account/create-profile?${query.toString()}`,
      { ...payload }
    );
    return response.data;
  },

  // complete organization onboarding (backend contract: POST /api/v2/account/complete-organization-profile)
  CompleteOrganizationOnboarding: async (
    params: { userId: string, businessCode: string },
    payload: OrganizationOnboardingPayload
  ) => {
    const response = await API.post<ApiResponse<string>>(
      `/api/v2/account/complete-organization-profile?UserId=${params.userId}&businessCode=${params.businessCode}`,
      { ...payload }
    );
    return response.data;
  },

  // verify otp
  VerifyOtp: async (payload: VerifyOtpPayloadTypes) => {
    const response = await API.post<ApiResponse<string>>(
      `/api/v2/account/verify-otp`,
      { ...payload }
    );
    return response.data;
  },

  // resend otp
  ResendOtp: async (payload: ResendOtpPayloadTypes) => {
    const response = await API.post<ApiResponse<string>>(
      `/api/v2/account/resend-otp`,
      { ...payload }
    );
    return response.data;
  },

  Orgsignup: async (payload: OrganizationSignupTypes, params: { businessCode: string, roleName: string }) => {
    const response = await API.post<ApiResponse<string>>(
      `/api/business/register-organization?businessCode=${params.businessCode}&roleName=${params.roleName}`,
      { ...payload }
    );
    return response.data;
  },

  getUser: async () => {
    const response: UserPayload = await API.get("/api/auth/user");
    return response;
  },
  updateUser: async (user: any) => {
    const response = await API.put("/api/auth/user", user);
    return response.data;
  },
  deleteUser: async () => {
    const response = await API.delete("/api/auth/user");
    return response.data;
  },
  forgotPassword: async (payload: ForgotPasswordPayloadTypes) => {
    const response = await API.post("/api/auth/forgot-password", {
      ...payload,
    });
    return response.data;
  },
  resetPassword: async (payload: ResetPasswordPayloadTypes) => {
    const response = await API.post("/api/auth/reset-password", {
      ...payload,
    });
    return response.data;
  },
  verifyEmail: async (payload: any) => {
    const response = await API.post("/api/auth/verify-email", { ...payload });
    return response.data;
  },
  resendVerificationEmail: async (payload: { email: string }) => {
    const response = await API.post("/api/auth/resend-verification-email", {
      ...payload,
    });
    return response.data;
  },
  logout: async () => {
    const response = await API.post("/api/v2/account/logout");
    return response.data;
  },

  /**
   * Updates the account password for the authenticated user.
   *
   * @param params - Business code query param
   * @param payload - Old / new / confirm password
   */
  changePassword: async (
    params: { businessCode: string },
    payload: ChangePasswordPayload,
  ): Promise<ApiResponse<unknown>> => {
    const response = await API.post<ApiResponse<unknown>>(
      `/api/v2/account/change-password?businessCode=${params.businessCode}`,
      payload,
    );
    return response.data;
  },

  /**
   * Updates the account PIN for the authenticated user.
   *
   * @param params - Business code query param
   * @param payload - Old / new / confirm PIN
   */
  changePin: async (
    params: { businessCode: string },
    payload: ChangePinPayload,
  ): Promise<ApiResponse<unknown>> => {
    const response = await API.post<ApiResponse<unknown>>(
      `/api/v2/account/change-pin?businessCode=${params.businessCode}`,
      payload,
    );
    return response.data;
  },
};

export default authApis;
