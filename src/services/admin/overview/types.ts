export interface OverviewSummary {
    totalWarehouse: number;
    totalAgents: number;
    totalCooperative: number;
    totalMappedFarms: number;
    totalInputs: number;
    totalFarmer:number;
    trainingPoints?:number
    percentageFarmerPerformance: number;
    percentageCooperativePerformance: number;
    percentageAgentPerformance: number;
    percentageWarehousePerformance : number;
}

export interface OverviewSummaryResponse {
    data: OverviewSummary;
}


export interface SubscribersSummary {
    totalActiveSubscribers: number;
    pendingSubscribers: number;
    partialPaymentSubscribers: number;
}

export interface SubscribersSummaryResponse {
    data: SubscribersSummary;
}

export interface InputTransitTracker{
    trackingId: string;
    transitStatus: string;
    from: string;
    inputName: string;
    quantityLoaded: number;
    deliveryLocation:string;
    dateShipped: string;
    dateReceived: string;
}

export interface InputTransitTrackerResponse {
data: InputTransitTracker[];
}
export interface WarehouseDataResponse{
    data: WarehouseData[]
}
export interface WarehouseData {
warehouseName: string;
location: string
stockSummary: WarehouseStock[]
}
export interface WarehouseStock{
    name: string;
    initialStockUp: number;
   value: number;
}

export interface WarehouseDataResponse{
    data: WarehouseData[]
}

export interface BundleSubscriptionData{
    name:string;
    value:number;
}

export interface BundleSubscriptionResponse{
    data: BundleSubscriptionData[];
}