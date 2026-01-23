/* eslint-disable @typescript-eslint/no-explicit-any */
import { API } from "../../config";
import { ApiResponse } from "../admin/warehouses/types";

export const operationApis = {
  changePassword: async (payload: {
    oldPassword: string;
    newPassword: string;
    confirmNewPassword: string;
  }) => {
    const response = await API.post<ApiResponse<string>>(
      "/api/auth/change-password",
      {
        ...payload,
      }
    );
    return response.data;
  },
};

export default operationApis;
