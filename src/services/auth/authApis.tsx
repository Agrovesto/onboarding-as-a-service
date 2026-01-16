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
} from "./types";
import { getLoginJsonHeaders } from "@/helperFunction";
export const authApis = {
  // login
  login: async (payload: LoginPayloadTypes) => {
    const response = await API.post<LoginResponsePayload>(
      `/api/auth/login?businessCode=${payload.bsCd}  `,
      {
        ...payload,
      },
      {
        headers: getLoginJsonHeaders(true),
      }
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
