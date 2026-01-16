export interface Coordinate {
  latitude: number;
  longitude: number;
}

export interface FarmPlot {
  cooperativeId: number;
  area:number;
  cooperativeName: string;
  farmerName: string;
  farmLocation: string;
  areaInSqMetre?: number;
  farmWard: string;
  farmLga: string;
  farmState: string;
  mappedBy?: string;
  farmerUserId?: string;
  coordinates: Coordinate[];
}
