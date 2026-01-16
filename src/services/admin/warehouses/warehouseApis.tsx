/* eslint-disable @typescript-eslint/no-explicit-any */
import { API } from "../../../config";
import {
  WarehouseResponse,
  WarehouseRequest,
  WarehouseInventoryResponse,
  WarehouseInventoryRequest,
} from "./types";

export const warehouseApis = {
  getWarehouses: async (params: {
    pageSize: number;
    pageNumber: number;
    businessCode: string;
  }) => {
    const response = await API.get<WarehouseResponse>(
      `api/warehouse-management/warehouse`,
      {
        params,
      }
    );
    return response.data;
  },
  createWarehouse: async (
    params: { businessCode: string },
    formData: WarehouseRequest
  ) => {
    const response: WarehouseResponse = await API.post(
      `api/warehouse-management/warehouse?businessCode=${params.businessCode}`,
      formData
    );
    return response;
  },
  assignWarehouse: async (
    params: {
      businessCode: string;
      userId: string;
      warehouseId: string;
    },
    payload: WarehouseRequest
  ) => {
    const response: WarehouseResponse = await API.post(
      `/api/warehouse-management/assign-warehouse-manager?warehouseId=${params.warehouseId}&businessCode=${params.businessCode}&userId=${params.userId} `,
      payload
    );
    return response;
  },

  getWarehouseInventory: async (params: any) => {
    const response = await API.get<WarehouseInventoryResponse>(
      `api/warehouse-management/inputs-by-warehouse?warehouseId=${params.warehouseId}&businessCode=${params.businessCode}`
    );
    return response.data;
  },

  addWarehouseInventory: async (
    params: {
      businessCode: string;
      warehouseId: string;
    },
    payload: WarehouseInventoryRequest
  ) => {
    const response: WarehouseInventoryResponse = await API.post(
      `/api/warehouse-management/create-warehouse-input?warehouseId=${params.warehouseId}&businessCode=${params.businessCode}`,
      payload
    );
    return response;
  },

  shipWarehouseInventory: async (
    params: {
      businessCode: string;
      warehouseId: string;
    },
    payload: any
  ) => {
    const response: WarehouseInventoryResponse = await API.post(
      `/api/warehouse-management/ship-input?warehouseId=${params.warehouseId}&businessCode=${params.businessCode}`,
      payload
    );
    return response;
  },

  receiveWarehouseInventory: async (
    params: {
      businessCode: string;
      warehouseId: string;
    },
    payload: WarehouseInventoryRequest
  ) => {
    const response: WarehouseInventoryResponse = await API.post(
      `/api/warehouse-management/receive-warehouse-input?warehouseId=${params.warehouseId}&businessCode=${params.businessCode}`,
      payload
    );
    return response;
  },
};

export default warehouseApis;
