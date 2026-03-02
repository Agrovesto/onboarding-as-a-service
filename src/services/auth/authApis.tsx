/* eslint-disable @typescript-eslint/no-explicit-any */
import { API } from "../../config";
import { ApiResponse } from "../admin/warehouses/types";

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
  CompleteOrganizationOnboardingParams,
} from "./types";
//import { getLoginJsonHeaders } from "@/helperFunction";
export const authApis = {
  // login
  login: async (params: any, payload: LoginPayloadTypes) => {
    const response = await API.post<LoginResponsePayload>(
      `/api/v2/account/login?businessCode=${params.businessCode}`,
      {
        ...payload,
      },
    );
    return response.data;
  },

  // load business
  loadBusiness: async (params: any) => {
    const response = await API.get<LoadBusinessResponsePayload>(
      `/api/auth/business?businessCode=${params.businessCode}&signage=${params.signage}`
    );
    return response.data;
  },

  // signup: async (payload: RegisterPayloadTypes) => {
  //   const response: RegisterResponsePayload = await API.post(
  //     "/api/auth/signup",
  //     { ...payload }
  //   );
  //   return response.data;
  // },


  // create account for all user types
  CreateAccount: async (params: any, payload: CreateAccountPayloadTypes) => {
    const response = await API.post<CreateAccountResponse>(
      `/api/v2/account/create-account?userType=${params.userType}&businessCode=${params.businessCode}`,
      { ...payload }
    );
    return response.data;
  },

  // create profile
  CreateProfile: async (params: any, payload: CreateProfilePayloadTypes) => {
    const response = await API.post<ApiResponse<string>>(
      `/api/v2/account/create-profile?userType=${params.userType}&UserId=${params.userId}&businessCode=${params.businessCode}`,
      { ...payload }
    );
    return response.data;
  },

  // complete organization onboarding (backend contract: POST /api/v2/account/complete-organization-profile)
  CompleteOrganizationOnboarding: async (
    params: CompleteOrganizationOnboardingParams,
    payload: OrganizationOnboardingPayload
  ) => {
    const response = await API.post<ApiResponse<string>>(
      `/api/v2/account/complete-organization-profile?UserId=${params.userId}&businessCode=${params.businessCode}`,
      { ...payload }
    );
    return response.data;
  },

// verify otp
VerifyOtp: async ( payload: VerifyOtpPayloadTypes) => {
  const response = await API.post<ApiResponse<string>>(
    `/api/v2/account/verify-otp`,
    { ...payload }
  );
  return response.data;
},

// resend otp
ResendOtp: async ( payload: ResendOtpPayloadTypes) => {
  const response = await API.post<ApiResponse<string>>(
    `/api/v2/account/resend-otp`,
    { ...payload }
  );
  return response.data;
},

  Orgsignup: async (payload: OrganizationSignupTypes, params: any) => {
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
  resendVerificationEmail: async (email: string) => {
    const response = await API.post("/api/auth/resend-verification-email", {
      email,
    });
    return response.data;
  },
};

export default authApis;
