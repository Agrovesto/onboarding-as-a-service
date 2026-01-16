export interface SubscriptionInterests {
    id: number;
    farmerUserId: string;
    farmerName: string;
    interestedBundleId: number;
    interestedBundleName: string;
    quantityOfInterest: number;
    expectedEquityPricePerBundle: number;
    expectedTotalEquityPrice: number;
    totalEquityPaid: number;
    totalQuantityPaidFor: number;
    paymentStatus: string;
    paymentDate: string;
    onBoardedOn: string;
    officerInChargeUserId: string;
    reference: string;
    location: string;
    cooperativeId: number
    belongToBusinessCode: string,    
    cooperativeName: string;
    officerInChargeName: string;
    status:number;
    subscriptionStatus:string;
    equitySubscriptionStatus:number;
    accountBalance : number;
}
export interface Disbursements {
    id: number;
    farmerUserId: string;
    farmerName: string;
    interestedBundleId: number;
    interestedBundleName: string;
    quantityOfInterest: number;
    expectedEquityPricePerBundle: number;
    expectedTotalEquityPrice: number;
    totalEquityPaid: number;
    totalQuantityPaidFor: number;
    paymentStatus: string;
    inputCollectedByPictureOf: string;
    disbursedOn: string;
    officerInChargeUserId: string;
    reference: string;
    location: string;
    cooperativeId: number
    belongToBusinessCode: string,    
    cooperativeName: string;
    officerInChargeName: string;
    status:number;
    subscriptionStatus:string;
    equitySubscriptionStatus:number;
    disbursedBy: string;
    inputAlreadyCollected: boolean
}
export interface SubscriptionInterestsResponse {
    data: SubscriptionInterests[]
    pageSize: number
    pageNumber: number
}
export interface SubscriptionPaymentResponse {
    data: SubscriptionPaymentRequest
}

export interface SubscriptionPaymentRequest{
    farmerUserId:string;
   interestedBundleId: string;
}