export interface Farmers {
    belongToBusinessCode: string,
    name: string,
    location: string,
    state: string,
    lga: string,
    phoneNumber: string,
    email: string | null,  
    userId: string,
    id: number,
    onBoardedOn: string,
    gender: string;
    cooperativeName: string;
    belongToCooperativeId : number;
    farmerImage:string;
    Bvn: string |undefined;
   isNinVerified: boolean,
    nin: string | undefined;
    
  organizationCode: string | undefined;
}

export interface FarmersResponse {
    data: Farmers[]
    pageSize: number
    pageNumber: number
}
export interface FarmResponse {
    data: FarmPlotDetails[]
}

export interface FarmPlotDetails{
    id: number,
    areaInDegress: number,
    areaInHectare: number,
    areaInSqMetre:number,
    belongToBusinessCode: string;
    farmLocation: string,
    farmState: string,
    farmLga: string,
    coordinateTakenBy: string,
    latitude1: number,
    latitude2: number,
    latitude3: number,
    latitude4: number,
    longitude1: number,
    longitude2: number,
    longitude3: number,
    longitude4: number,
    createdOn: string;
}