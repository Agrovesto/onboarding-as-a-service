import axios, { AxiosError, InternalAxiosRequestConfig } from "axios";
import { QueryClient, QueryFunctionContext } from "react-query";

import { Store } from "../states/store";

export const API = axios.create({

  baseURL: import.meta.env.VITE_BASE_URL,
});


API.defaults.headers.common.Accept = "application/json";
API.defaults.headers.common["Content-Type"] = "application/json";

//  request interceptor
API.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    const { token } = Store.getState().auths;
    if (token) {
    config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error: unknown) =>
    Promise.reject(error instanceof Error ? error : new Error(String(error))),
);

// Add response interceptor
API.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    if (error.response?.status === 401) {
      // Store.dispatch(reset()); // Clear token using Redux action
      // restore initial auth state
      // window.location.href = "/login";
    }
    throw error;
  },
);

// Create a QueryClient instance
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      queryFn: async ({ queryKey }: QueryFunctionContext) => {
        const response = await API.get(queryKey[0] as string);
        return response.data;
      },
    },
  },
});
