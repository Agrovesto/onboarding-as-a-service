import { OrganizationDto } from "@/states/slices/authReducer";

export interface UserPayload {
  token: string;
  tokenType: number;
  expiresOn: string;    
  id: string;
  phone_number: string;
  email: string;
  name: string;
  twoFactorEnabled: boolean;
  expiresIn: number;
  roles: string[];
  activeRole: string;
  organizations: OrganizationDto[] | null;
  businesses: [
    {
        businessCodeSignageSalt: string;
        businessId: number;
        businessCode: string;
        businessName: string;
        contactEmail: string;
        supportEmail: string;
        disputeEmail: string;
        businessEmail: string;
        phoneNumber: string;
        address: string;
        bvn: string;
        nin: string;
        website: string;
        businessStatus: number;
        createdOn: string;
        totalStaffCount: number;
        propagateUrl: string;
    }
  ] | null;
  businessCode: string;
  requiresCredentialChange: boolean;
  securityNotice: string | null;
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
    phone_number: string;
    email: string;
    twoFactorEnabled: boolean;
    expiresIn: number;
    roles: string[];
    organizations: OrganizationDto[] | null;
    businesses: [
      {
          businessCodeSignageSalt: string;
          businessId: number;
          businessCode: string;
          businessName: string;
          contactEmail: string;
          supportEmail: string;
          disputeEmail: string;
          businessEmail: string;
          phoneNumber: string;
          address: string;
          bvn: string;
          nin: string;
          website: string;
          businessStatus: number;
          createdOn: string;
          totalStaffCount: number;
          propagateUrl: string;
      }
    ] | null;
    businessCode: string;
    requiresCredentialChange: boolean;
    securityNotice: string | null;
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
    email?: string;
    password?: string;
    phonenumber?: string;
    pin?: string;
    loginMethod?: number;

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

  export interface CreateAccountPayloadTypes {
    phoneNumber?: string | null;
    pin?: string | null;
    password?: string | null;
    email?: string | null;
  }
  export interface CreateAccountResponse{
      code: string;
      succeeded: boolean;
      message: string;
      data: {
        id: string;
        phoneNumber: string | null;
        pin: string | null;
        password: string;
        email: string;
        /** When true, onboarding should redirect to login instead of continuing profile. */
        shouldLogin?: boolean;
        /** @deprecated Prefer `shouldLogin` for flow branching. */
        isExisting?: boolean;
        /** @deprecated Backend previously emitted PascalCase; keep until rollout complete. */
        IsExisting?: boolean;
      };
  } 

  export interface CreateProfilePayloadTypes {
    onboardedByUserId: string;
      id: string;
      phoneNumber: string;
      email: string;
      createdOn: string;
      createdBy: string;
      dateModified: string;
      modifiedBy: string;
      firstName: string;
      fullName: string;
      middleName: string;
      lastName: string,
      location: string,
      state: string,
      lga: string,  
      ward: string,
      gender: string,
      dateOfBirth: string,
      bvn: string,
      nin: string,
      farmerCategory: string,
      yearsInAgric: number,
      highestLevelOfEducation: string,
      valueChainDto: [
        {
          valueChainType: string,
          items: [
            string,
            string
          ]
        },
        {
          valueChainType: string,
          items: [
            string,
            string
          ]
        }
      ]
    }
  
  export interface VerifyOtpPayloadTypes {
code: string;
    userId: string;
    purpose: number;
  }
  export interface ResendOtpPayloadTypes {
    otpTarget: number;
    userId: string;
    purpose: number;
  }

  export type OrganizationType = 'Business' | 'Limited Liability' | 'Public Limited Liability' | 'NGO';
  export type ManagerRole = 'Admin' | 'Director' | 'COO' | 'CEO' | 'CTO';

  export interface OrganizationOnboardingPayload {
    contactPhone?: string;
    contactEmail?: string;
    companyName: string;
    organizationType: OrganizationType;
    cacNumber: string;
    state: string;
    lga: string;
    address: string;
    managerFirstName: string;
    managerLastName: string;
    managerEmail: string;
    managerPhone: string;
    managerRole: ManagerRole;
    managerRoleOther?: string;
  }

/** Body for POST /api/v2/account/change-password */
export interface ChangePasswordPayload {
  oldPassword: string;
  newPassword: string;
  confirmPassword: string;
}

/** Body for POST /api/v2/account/change-pin */
export interface ChangePinPayload {
  oldPin: string;
  newPin: string;
  confirmPin: string;
}

