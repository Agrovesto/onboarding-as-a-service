import axios, { AxiosError, InternalAxiosRequestConfig } from "axios";
import { QueryClient, QueryFunctionContext } from "react-query";

import { Store } from "../states/store";

export const API = axios.create({

  baseURL: import.meta.env.VITE_BASE_URL,
});


API.defaults.headers.common.Accept = "application/json";
API.defaults.headers.common["Content-Type"] = "application/json";

/**
 * Returns true when organizationCode is already present on the request
 * (either in Axios params or embedded in the URL query string).
 *
 * @param config - Outgoing Axios request config
 * @returns Whether organizationCode is already set
 */
const requestAlreadyHasOrganizationCode = (
  config: InternalAxiosRequestConfig,
): boolean => {
  const params = config.params as Record<string, unknown> | undefined;
  if (params?.organizationCode != null && params.organizationCode !== "") {
    return true;
  }

  const url = config.url ?? "";
  try {
    const queryString = url.includes("?") ? url.slice(url.indexOf("?") + 1) : "";
    if (!queryString) return false;
    const searchParams = new URLSearchParams(queryString);
    const existing = searchParams.get("organizationCode");
    return existing != null && existing !== "";
  } catch {
    return false;
  }
};

//  request interceptor
API.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    const { token, activeOrganization } = Store.getState().auths;
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    const organizationCode = activeOrganization?.organizationCode;
    if (organizationCode && !requestAlreadyHasOrganizationCode(config)) {
      config.params = {
        ...(config.params as Record<string, unknown> | undefined),
        organizationCode,
      };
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
