export interface Agent {
  name: string;
  location: string;
  state: string;
  lga: string;
  email: string;
  phoneNumber: string;
  userId: string;
  id: number;
  belongToBusinessCode: string;
  onBoardedOn: string;
  organizationCode: string;
  supervisorUserId
: string;
}

export interface AgentResponse {
  data: Agent[];
  pageSize: number;
  pageNumber: number;
}

export interface Bank {
  id: number,
  cbn: string,
  bankcode: string,
  bankname: string,
  is_active: boolean,
  supports_readycash_ussd_funding: boolean
}

export interface BankResponse {
  code: string;
  succeeded: boolean;
  message: string;
  data: Bank[];
}

export interface Cities{
  name:string;
  lgaId: number;
  statesStateId: number
}

export interface CitiesResponse {
  code: string;
  succeeded: boolean;
  message: string;
  data: Cities[];
}

export interface Wards{
  name:string;
  lgaId: number;
  longitude: number;
  latitude: number;
  wardId: number
}

export interface WardResponse {
  code: string;
  succeeded: boolean;
  message: string;
  data: Wards[];
}

export interface States{
  state: string;
  stateId: number;
}

export interface StatesResponse {
  code: string;
  succeeded: boolean;
  message: string;
  data: States[];
}