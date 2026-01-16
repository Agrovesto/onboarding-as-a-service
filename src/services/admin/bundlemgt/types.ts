export interface Bundle {
    id: number;
    name: string;
    description: string;
    bundlePrice: number;
    bundleEquityPlusCommission: number;
    bundleEquityPrice: number;
    totalBundlePackagePacked: number;
    totalBundlePackageRequested: number;
    belongToBusinessCode: string;
    totalBundlePackageDisbursed: string;   
    warehouseId: number;
    warehouseName?: string;
    bundlePackage: BundlePackage[];
}
export interface BundlePackage {
    id: number;
    name: string;
    bundleId: number;
    unit:number;
    price:number;
    warehouseInputInventoryId: number;
}
export interface BundleMgtResponse {
    data: Bundle[];
    pageSize: number;
    pageNumber: number;
}

export interface BundleMgtRequest {
    
  maturityDate: string;
    name: string;
    bundleEquityPrice: number;
    equityPercentage: number;
    commissionPrice: number,
    shouldAddCommission: boolean,
    isPercentageEquity: boolean;
    description: string;
    bundlePrice: number;
    warehouseId: number;
    bundlePackage: BundlePackageRequest[];
    otherBundlePaymentCosts: OtherBundlePaymentCostModel[];
}

export interface OtherBundlePaymentCostModel {
    name: string;
    description: string;
    amount: number;
    
}
export interface BundlePackageRequest {
    price: number;
    unit:number;
    name:string;
    unitBalance: number;
    warehouseInputInventoryId: number;
}
