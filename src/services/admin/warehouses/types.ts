export interface Warehouse {
    id: number;
    name: string;
    location: string;
    state: string;
    lga: string;
    capacity: string;
    belongToBusinessCode: string;
    createdOn: string;
}

export interface WarehouseResponse {
    data: Warehouse[];
    pageSize: number;
    pageNumber: number;
}

export interface WarehouseRequest {
    name: string;
    location: string;
    state: string;
    lga: string;
    capacity?: string;
    phoneNumber?: string;
}

export interface WarehouseInventory {
    id: number;
    inputName: string;
    inputDescription: string;
    type: string;
    brand: string;
    inputComingFrom: string;
    deliveredTo: string;
    receivedBy: string;
    isAvailable: boolean;
    transitStatus: number;
    price: number;
    size: string;
    unitBalance: number;
    inventoryStockedOn: string;
    reference: string;
    warehouseId: number;
    status:number;
    unitStockedUp:number;
}
export interface WarehouseInventoryRequest
{
    inputName: string;
    inputDescription: string;
    type: string;
    brand: string;
    inputComingFrom: string;
    deliveredTo?: string;
    receivedBy?: string;
    price: number;
    size: string;
    unitStockedUp:number;
    unitBalance: number;
    id?: number;
}
export interface WarehouseInventoryResponse {
    data: WarehouseInventory[];
    pageSize: number;
    pageNumber: number;
}

export interface ApiResponse<T>{
    data: T;
    message: string;
    pageSize:number;
    pageNumber: number;
    count: number;
    totalPages: number;
    succeeded: boolean;
}