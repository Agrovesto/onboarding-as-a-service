export interface VisitationType {
    id: number;
    name: string;
    description: string;
    
}
export interface VisitationTypeRequest {

    name: string;
    description: string;
    
}
export interface VisitationTypeResponse {
    data: VisitationType[];
    pageSize: number;
    pageNumber: number;
}

export interface VisitationLog{
    id: number;
    farmActivityId: number;
    farmerUserId: string;
    farmerName: string;
    description: string;
    recommendation: string;
    createdOn: string;
    officerInChargeId:string;
    createdBy: string;
    officerName: string;
    cooperativeId: number;
    belongToBusinessCode: string;
    activityType: string;
    supportingImageUrl: string;
}

export interface VisitationLogResponse{
    data: VisitationLog[];
    pageSize: number;
    pageNumber: number;
}
export interface VisitationLogRequest{
    farmActivityId: number;
    farmerUserId: string;
    description: string;
    recommendation: string;
    farmerTransportCost: number;
    farmerLabourCost:number;
    inputCost:number;
    inputType:string;
    otherCost:number;
    totalCost: number;
    supportingImageUrl: string;
}

