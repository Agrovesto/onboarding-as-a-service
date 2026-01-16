import { OrganizationDto } from "@/states/slices/authReducer";

export interface UserPayload {
  id: string;
  name: string;
  email: string;
  phone_number: string;
}


export interface LoginResponsePayload {
  code: string;
  succeeded: boolean;
  message: string;
  data: {
    token: string;
    tokenType: number;
    expiresOn: string;
    id: string;
    twoFactorEnabled: boolean;
    expiresIn: number;
    roles: string[];
    organizations: OrganizationDto[] | null;
  };
}

export interface LoadBusinessResponsePayload {
  code: string;
  succeeded: boolean;
  message: string;
  data: {
    businessCode: string;
    businessName: string;
    phoneNumber: string;
    businessEmail: string;
    businessLogo: string;
    address: string;
    website: string;
  };
}

  export interface LoginPayloadTypes {
    username: string;
    password: string;
    phonenumber: string;
    pin: string;
    loginMethod: number;
    bsCd: string;
  }

export interface RegisterResponsePayload {
  data: {
    success: boolean;
      message: string;
      data: {
        name: string;
        email: string;
        phone_number: string;
       
      };
    };
  }




  export interface RegisterPayloadTypes {
  email: string;

  password: string;
  confirmPassword: string;
}

  export interface ForgotPasswordPayloadTypes {
    email: string;
  }

  export interface ResetPasswordPayloadTypes {
    email: string;
    password: string;
  }

  export interface OrganizationSignupTypes{
    organizationName: string;
    contactPerson: string;
    contact: string;
    contactEmail: string;
    organizationEmail: string;
    location: string;
    password: string;
  }
export interface OrganizationSignupResponsePayload {
  
    succeeded: boolean;
      message: string;
      code:number;
      data: string;
  }
