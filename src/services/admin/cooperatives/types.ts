export interface Cooperatives {
    name: string | null,
    location: string,
    state: string,
    lga: string,
    contactPerson: string,
    email: string | null,
    phoneNumber: string,
    userId: string,
    id: number,
    belongToBusinessCode: string,
    hasbeenAssignedAgent: boolean,
    onBoardedOn: string,
    isAssignedToAgentId: number,
    totalFarmers: number

}

export interface CooperativesResponse {
    data: Cooperatives[]
    pageSize: number
    pageNumber: number
}