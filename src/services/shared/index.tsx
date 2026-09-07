/* eslint-disable @typescript-eslint/no-explicit-any */
import {
  BankResponse,
  CitiesResponse,
  StatesResponse,
  WardResponse,
  
} from "../admin/agents/types";
import { ApiResponse } from "../admin/warehouses/types";

import { 
  ActionResponse,
  CreateWalletPayload, 
  FarmerCredit, 
  FarmerDetailDto, 
  GetInputFinancingCategoriesResponse, 
  GetSubscriptionDetailForInputFinancingResponse,
  GetWalletLinkedPackagesParams,
  InitiateCommitmentPaymentForInputFinancingParams,
  InitiateCommitmentPaymentForInputFinancingPayload,
  InputFinancingDashboardData, 
  InputFinancingPaymentResult,
  InputFinancingPOV, 
  InputFinancingScopedParams, 
  InitiateTopUpResponse, 
  LinkedInputPackageDto,
  NameEnquiryResponse, 
  NinValidationResult, 
  NINVerificationResponse, 
  ProfileVerificationResponse, 
  RecordRepaymentForInputFinancingParams,
  RecordRepaymentForInputFinancingPayload,
  SubscriberType, 
  UpdatePinPayload, 
  UserProfileResponse, 
  ValidatePinPayload, 
  ValidatePinResult, 
  VerifyPinResetOtpPayload, 
  WalletPinResetOtpResult, 
  WalletProviderResponse, 
  WalletsResponse, 
  WalletTransactionsResponse, 
  WalletWithdrawData,
  UpdateProfileParams,
  UpdateProfilePayload, 
} from "./type";

import { API } from "@/config";
const resolveEnv = (env?: string) => env ?? (import.meta.env.VITE_DEMO as string | undefined) ?? '';

/**
 * Appends organizationCode to a query string builder when present.
 *
 * @param searchParams - URLSearchParams being built for the request
 * @param organizationCode - Active organization code
 */
const appendOrganizationCode = (
    searchParams: URLSearchParams,
    organizationCode: string,
): void => {
    if (organizationCode) {
        searchParams.set('organizationCode', organizationCode);
    }
};

export const sharedApis = {
  // get banks
  payout: async (params: any, payloads: any) => {
    const response = await API.post<ApiResponse<any>>(
      `/api/payout/withdraw?businessCode=${params.businessCode}&env=${params.env}`,
      {
        ...payloads,
      }
    );
    return response.data;
  },
  nameEnquiry: async ({
    env = (import.meta.env.VITE_DEMO as string | undefined) ?? '',
    accountNumber,
    bankCode,
    businessCode,
  }: {
    env?: string; // Made optional since it has a default value
    accountNumber: string;
    bankCode: string;
    businessCode: string;
  }) => {
    const response = await API.get<ApiResponse<NameEnquiryResponse>>(
      `api/bank/name-inquiry/${accountNumber}/${bankCode}?env=${env}&businessCode=${encodeURIComponent(businessCode)}`
    );
    return response.data;
  },

  // profile ------------------------------------------------------------------------

  nin: async (params: { nin: string; businessCode: string }) => {
    const response = await API.get<ApiResponse<NINVerificationResponse>>(
      `api/lov/nin/${params.nin}?businessCode=${encodeURIComponent(params.businessCode)}`
    );
    return response.data;
  },
  verifyNin: async (params: { nin: string; businessCode: string }): Promise<NinValidationResult> => {
    const response = await API.get<ApiResponse<any>>(
      `api/lov/nin/${params.nin}?businessCode=${encodeURIComponent(params.businessCode)}`
    );
    const payload = response.data as {
      succeeded?: boolean;
      message?: string;
      detail?: string;
      status?: boolean | string;
      response_code?: string;
      data?: unknown;
      isValid?: boolean;
      valid?: boolean;
    };
    const data = payload.data as { isValid?: boolean; valid?: boolean; status?: boolean | string } | undefined;
    const succeeded = payload.succeeded !== false;
    const statusValue = data?.status ?? payload.status;
    const statusIsInvalid = statusValue === false || statusValue === "false" || statusValue === "invalid";
    const explicitValidity = data?.isValid ?? data?.valid ?? payload.isValid ?? payload.valid;
    const responseCode = payload.response_code;
    const isValid =
      typeof explicitValidity === "boolean"
        ? explicitValidity
        : succeeded && !statusIsInvalid && responseCode !== "01" && responseCode !== "99";
    const message = String(payload.message ?? payload.detail ?? (isValid ? "NIN verified." : "NIN is invalid."));
    return {
      isValid,
      message,
      rawResponse: payload,
    };
  },
  getUserProfile: async (params: { userId: string }) => {
    const response = await API.get<ApiResponse<UserProfileResponse>>(
      `api/v2/profile/user-profile?userId=${params.userId}`
    );
    return response.data;
  },

  updateProfile :async (
    params: UpdateProfileParams, 
    payload: UpdateProfilePayload
  ) => {
    // 1. Resolve role segment from the incoming parameter
    const roleSegment = params.userType.toLowerCase();

    // 2. Build search parameters standardly
    const searchParams = new URLSearchParams({
        userId: params.userId,
    });

    // 3. Construct dynamic route based on caller's userType
    const response = await API.post<ApiResponse<boolean>>(
      `/api/v2/${roleSegment}/update-profile?${searchParams.toString()}`,
      payload
    );

    return response.data;
  },

  /** POST /api/v2/profile/verify-bvn?Env=&UserId=&businessCode= { number } */
  verifyProfileBvn: async (params: { userId: string; businessCode: string; number: string; env?: string }) => {
    const env = resolveEnv(params.env);
    const response = await API.post<ApiResponse<ProfileVerificationResponse>>(
      `api/v2/profile/verify-bvn?Env=${encodeURIComponent(env)}&UserId=${encodeURIComponent(
        params.userId
      )}&businessCode=${encodeURIComponent(params.businessCode)}`,
      { number: params.number }
    );
    return response.data;
  },

  /** POST /api/v2/profile/verify-nin?UserId=&businessCode=&Env= { number } */
  verifyProfileNin: async (params: { userId: string; businessCode: string; number: string; env?: string }) => {
    const env = resolveEnv(params.env);
    const response = await API.post<ApiResponse<ProfileVerificationResponse>>(
      `api/v2/profile/verify-nin?UserId=${encodeURIComponent(params.userId)}&businessCode=${encodeURIComponent(
        params.businessCode
      )}&Env=${encodeURIComponent(env)}`,
      { number: params.number }
    );
    return response.data;
  },

  /** POST /api/v2/profile/request-otp?Env=&UserId=&businessCode= { number } */
  requestPhoneOtp: async (params: { userId: string; businessCode: string; number: string; env?: string }) => {
    const env = resolveEnv(params.env);
    const response = await API.post<ApiResponse<ProfileVerificationResponse>>(
      `api/v2/profile/request-otp?Env=${encodeURIComponent(env)}&UserId=${encodeURIComponent(
        params.userId
      )}&businessCode=${encodeURIComponent(params.businessCode)}`,
      { number: params.number }
    );
    return response.data;
  },

  /** POST /api/v2/profile/resend-otp?Env=&UserId=&businessCode= { otpTarget, userId } — Email=0, Phone=1 */
  resendOtp: async (params: { userId: string; businessCode: string; otpTarget: 0 | 1; env?: string }) => {
    const env = resolveEnv(params.env);
    const response = await API.post<ApiResponse<ProfileVerificationResponse>>(
      `api/v2/profile/resend-otp?Env=${encodeURIComponent(env)}&UserId=${encodeURIComponent(
        params.userId
      )}&businessCode=${encodeURIComponent(params.businessCode)}`,
      { otpTarget: params.otpTarget, userId: params.userId }
    );
    return response.data;
  },

  /** POST /api/v2/profile/verify-otp { code, userId } */
  verifyPhoneOtp: async (params: { code: string; userId: string }) => {
    const response = await API.post<ApiResponse<ProfileVerificationResponse>>(`api/v2/profile/verify-otp`, {
      code: params.code,
      userId: params.userId,
    });
    return response.data;
  },


  farmerDashboard: async (params: {
    userId: string;
    businessCode: string;
    startDate: string;
    endDate: string;
  }) => {
    const response = await API.get<ApiResponse<any>>(
      `api/report/farmer-dashboard?userId=${params.userId}&businessCode=${params.businessCode}&startDate=${params.startDate}&endDate=${params.endDate}`
    );
    return response.data;
  },

  getBanks: async (params: { businessCode: string }) => {
    const env = import.meta.env.VITE_DEMO as string;
    
    const response = await API.get<BankResponse>(
      `/api/bank?env=${encodeURIComponent(env)}&businessCode=${encodeURIComponent(params.businessCode)}`
    );
    return response.data;
  },

  walletWithdraw: async (
    params: {
      businessCode: string;
      env?: string;
      UserId: string;
    },
    payload: {
      UserWalletId: string;
      Amount: number;
      WalletProviderCode: string;
      Description: string;
      RecipientAccount: string;
      RecipientName: string;
      TransactionPin: string;
    }

  ) => {
    const env = params.env ?? (import.meta.env.VITE_DEMO as string | undefined) ?? '';
    const response = await API.post<ApiResponse<WalletWithdrawData>>(
      `/api/v2/wallet/wallet-withdraw?businessCode=${encodeURIComponent(
        params.businessCode
      )}&env=${env}&UserId=${encodeURIComponent(params.UserId)}`,
      payload
    );
    return response.data;
  },

  getUserWallet: async (params: {
    env: string;
    userId: string;
    businessCode: string;
  }) => {
    const response = await API.get<ApiResponse<any>>(
      `api/business/wallet-details?env=${params.env}&userId=${params.userId}&businessCode=${params.businessCode}`
    );
    return response;
  },
  getStates: async (params: { businessCode: string }) => {
    const response = await API.get<StatesResponse>(
      `/api/lov/states?businessCode=${encodeURIComponent(params.businessCode)}`
    );
    return response.data;
  },

  getCities: async (params: { stateId: number; businessCode: string }) => {
    const response = await API.get<CitiesResponse>(
      `/api/lov/lga/${params.stateId}?businessCode=${encodeURIComponent(params.businessCode)}`
    );
    return response.data;
  },
  getWards: async (params: { lgaId: number; businessCode: string }) => {
    const response = await API.get<WardResponse>(
      `/api/lov/wards/${params.lgaId}?businessCode=${encodeURIComponent(params.businessCode)}`
    );
    return response.data;
  },
  // signUp: async (params: any, payloads: any) => {
  //   const response = await API.post(
  //     `/api/business/register?userType=${params.roleName}&roleName=${params.roleName}&businessCode=${params.businessCode}&subAccountType=${params.roleName}&env=${params.env}&organizationCode=${params.orgCode || ""}&userId=${params.userId || ""}`,
  //     {
  //       ...payloads,
  //     }
  //   );
  //   return response.data;
  // },
  signUp: async (params: any, payloads: any) => {
    const query = new URLSearchParams({
      userType: params.roleName,
      roleName: params.roleName,
      businessCode: params.businessCode,
      subAccountType: params.roleName,
      env: params.env,
    });

    // Add referral parameters ONLY if present
    if (params.orgCode) query.append("organizationCode", params.orgCode);
    if (params.userId) query.append("userId", params.userId);

    const response = await API.post(
      `/api/business/register?${query.toString()}`,
      payloads
    );

    return response.data;
  },

  farmerDetail: async (params?: { userId?: string }) => {
    const query = params?.userId ? `?userId=${params.userId}` : "";
    const response = await API.get<ApiResponse<FarmerDetailDto>>(
      `/api/business/farmer-detail${query}`
    );
    return response.data;
  },

  creditScore: async (params: any) => {
    const response = await API.get<ApiResponse<FarmerCredit[]>>(
      `/api/InputFinancingManagement/credit-score?businessCode=${params.businessCode}`
    );
    return response.data;
  },

  /*-------------------------------------------------------------*/
  //----------------------------- WALLET HELPERS ------------------------------
  /*-------------------------------------------------------------*/
  getWalletProviders: async (params: { businessCode: string }) => {
    const response = await API.get<WalletProviderResponse>(
      `/api/lov/wallet/provider?businessCode=${encodeURIComponent(params.businessCode)}`
    );
    return response.data;
  },

  getUserWallets: async ({
    businessCode,
    userId,
    id,
    pageNumber = 1,
    pageSize = 20,
  }: {
    businessCode: string;
    userId: string;
    id?: string | number;
    pageNumber?: number;
    pageSize?: number;
  }): Promise<WalletsResponse> => {
    const env = import.meta.env.VITE_DEMO as string;
    const query = new URLSearchParams({
      businessCode,
      UserId: userId,
      Env: env,
      ...(id !== undefined && id !== null ? { id: id.toString() } : {}),
      pageNumber: pageNumber.toString(),
      pageSize: pageSize.toString(),
    }).toString();

    const response = await API.get<WalletsResponse>(
      `/api/v2/wallet/user-wallet?${query}`
    );
    return response.data;
  },

  createUserWallet: async (
    params: {
      businessCode: string;
      organizationCode: string;
      userId: string;
    }, 
    payload: CreateWalletPayload
  ) => {
    const env = import.meta.env.VITE_DEMO as string;
    const response = await API.post<ApiResponse<unknown>>(
      `/api/v2/wallet/create?businessCode=${params.businessCode}&organizationCode=${params.organizationCode}&userId=${params.userId}&env=${env}`,
      payload
    );
    return response.data;
  },

  getWalletSummary: async (params: {
    businessCode: string;
    organizationCode: string;
    userId: string;
  }) => {
    const env = import.meta.env.VITE_DEMO as string;
    const response = await API.get<ApiResponse<any>>(
      `/api/v2/farmer/wallet-summary?businessCode=${params.businessCode}&organizationCode=${params.organizationCode}&userId=${params.userId}&env=${env}`
    );
    return response.data;
  },

  getWalletTransactions: async (params: {
    businessCode: string;
    id: number | string;
    pageNumber?: number;
    pageSize?: number;
    /** 'all' | 'credit' | 'debit' — 'all' is simply omitted from the query */
    type?: '' | '1' | '2';
    /** yyyy-mm-dd */
    dateFrom?: string;
    /** yyyy-mm-dd */
    dateTo?: string;
    search?: string;
    reference?: string;
  }): Promise<WalletTransactionsResponse> => {
    const query = new URLSearchParams({
      businessCode: params.businessCode,
      id: params.id.toString(),
      pageNumber: (params.pageNumber ?? 1).toString(),
      pageSize: (params.pageSize ?? 5).toString(),
    });
    if (params.type) query.append('transactionType', params.type);
    if (params.dateFrom) query.append('startDate', params.dateFrom);
    if (params.dateTo) query.append('endDate', params.dateTo);
    if (params.search) query.append('search', params.search);

    const response = await API.get<WalletTransactionsResponse>(
      `/api/v2/farmer/user-wallet-transaction?${query.toString()}`
    );
    return response.data;
  },

  //pending BE implementation
  exportWalletTransactions: async (params: {
    businessCode: string;
    id: number | string;
    type?: 'all' | 'credit' | 'debit';
    dateFrom?: string;
    dateTo?: string;
    search?: string;
    format?: 'csv' | 'xlsx';
  }): Promise<Blob> => {
    const query = new URLSearchParams({
      businessCode: params.businessCode,
      id: params.id.toString(),
      format: params.format ?? 'csv',
    });
    if (params.type && params.type !== 'all') query.append('transactionType', params.type);
    if (params.dateFrom) query.append('startDate', params.dateFrom);
    if (params.dateTo) query.append('endDate', params.dateTo);
    if (params.search) query.append('search', params.search);

    const response = await API.get(
      `/api/v2/farmer/user-wallet-transaction/export?${query.toString()}`,
      { responseType: 'blob' }
    );
    return response.data as Blob;
  },

  initiateTopup: async ({
    params,
    payload,
  }: {
    params: {
      businessCode: string;
      userId: string;
      env?: string;
    };
    payload: {
      userWalletId: number;
      amount: number;
      walletProviderCode: string;
      description?: string;
      email?: string;
      phoneNumber?: string;
    };
  }) => {
    const env = params.env ?? (import.meta.env.VITE_DEMO as string | undefined) ?? '';
    const response = await API.post<ApiResponse<InitiateTopUpResponse>>(
      `/api/v2/farmer/wallet-topup?businessCode=${encodeURIComponent(
        params.businessCode
      )}&UserId=${encodeURIComponent(params.userId)}&env=${encodeURIComponent(env)}`,
      payload
    );
    return response.data;
  },

  completeTransaction: async (params: {
    businessCode: string;
    reference: string;
    walletProviderCode: string;
    env?: string;
  }) => {
    const env = params.env ?? (import.meta.env.VITE_DEMO as string | undefined) ?? '';
    const response = await API.get<ApiResponse<boolean>>(
      `/api/v2/wallet/complete-payment?businessCode=${encodeURIComponent(
        params.businessCode
      )}&reference=${encodeURIComponent(
        params.reference
      )}&env=${encodeURIComponent(env)}&walletProviderCode=${encodeURIComponent(
        params.walletProviderCode
      )}`
    );
    return response.data;
  },

  // 1. Validate Current Wallet PIN
  validateWalletPin: async ({
    businessCode,
    env = resolveEnv(),
    userId,
    payload,
  }: {
    businessCode: string;
    env?: string;
    userId?: string;
    payload: ValidatePinPayload;
  }) => {
    const userQuery = userId ? `&UserId=${encodeURIComponent(userId)}` : '';
    const response = await API.post<ApiResponse<ValidatePinResult>>(
      `/api/v2/wallet/validate-pin?businessCode=${encodeURIComponent(businessCode)}&env=${env}${userQuery}`,
      payload
    );
    return response.data;
  },

  // 2. Send Wallet PIN Reset OTP
  sendPinResetOtp: async ({
    businessCode,
    env = resolveEnv(),
    userId,
    channel
  }: {
    businessCode: string;
    env?: string;
    userId?: string;
    channel: 'EMAIL' | 'SMS';
  }) => {
    const userQuery = userId ? `&UserId=${encodeURIComponent(userId)}` : '';
    const response = await API.post<ApiResponse<WalletPinResetOtpResult>>(
      `/api/v2/wallet/send-pin-reset-otp?businessCode=${encodeURIComponent(businessCode)}&env=${env}${userQuery}&channel=${channel}`,
    );
    return response.data;
  },

  // 3. Update Wallet PIN (using validation or reset token)
  updateWalletPin: async ({
    businessCode,
    env = resolveEnv(),
    userId,
    payload,
  }: {
    businessCode: string;
    env?: string;
    userId?: string;
    payload: UpdatePinPayload;
  }) => {
    const userQuery = userId ? `&UserId=${encodeURIComponent(userId)}` : '';
    const response = await API.post<ApiResponse<boolean>>(
      `/api/v2/wallet/update-pin?businessCode=${encodeURIComponent(businessCode)}&env=${env}${userQuery}`,
      payload
    );
    return response.data;
  },

  // 4. Verify Wallet PIN Reset OTP
  verifyPinResetOtp: async ({
    businessCode,
    env = resolveEnv(),
    userId,
    payload,
  }: {
    businessCode: string;
    env?: string;
    userId?: string;
    payload: VerifyPinResetOtpPayload;
  }) => {
    const userQuery = userId ? `&UserId=${encodeURIComponent(userId)}` : '';
    const response = await API.post<ApiResponse<ValidatePinResult>>(
      `/api/v2/wallet/verify-pin-reset-otp?businessCode=${encodeURIComponent(businessCode)}&env=${env}${userQuery}`,
      payload
    );
    return response.data;
  },

  /*-------------------------------------------------------------*/




  getInputFinancingCategories: async (params: { businessCode: string }) => {
    const response = await API.get<GetInputFinancingCategoriesResponse>(`/api/lov/inputfinancing-categories?businessCode=${params.businessCode}`);
    return response.data;
  },
  //FarmerCredit

  
  // Add this function to your API service object
  getInputFinancingDashboard: async ({
    businessCode,
    pov = 'farmer',
    env = resolveEnv(),
  }: {
    businessCode: string;
    pov?: InputFinancingPOV;
    env?: string;
  }): Promise<ApiResponse<InputFinancingDashboardData>> => {
    const response = await API.get<ApiResponse<InputFinancingDashboardData>>(
      `/api/v2/input-financing/${pov}-dashboard?businessCode=${encodeURIComponent(businessCode)}&env=${encodeURIComponent(env)}`
    );
    return response.data;
  },

  getSubscriptionDetailForInputFinancing: async (params: InputFinancingScopedParams, subscriptionId: number, viewType: SubscriberType) => {
      const searchParams = new URLSearchParams({
          businessCode: params.businessCode,
          subscriptionId: String(subscriptionId),
          viewType: String(viewType),
          currentLoggedInUserRole: params.activeRole ?? '',
      });
      appendOrganizationCode(searchParams, params.organizationCode);
      const response = await API.get<GetSubscriptionDetailForInputFinancingResponse>(`/api/v2/input-financing/subscription-detail?${searchParams.toString()}`);
      return response.data;
  },

  sendCommitmentReminderForInputFinancing: async (params: InputFinancingScopedParams, subscriptionId: number) => {
    const searchParams = new URLSearchParams({
        businessCode: params.businessCode,
        subscriptionId: String(subscriptionId),
    });
    appendOrganizationCode(searchParams, params.organizationCode);
    const response = await API.post<ActionResponse>(`/api/v2/input-financing/subscription/commitment-reminder?${searchParams.toString()}`);
    return response.data;
  },

  getWalletLinkedPackages: async (
    params: GetWalletLinkedPackagesParams
  ): Promise<ApiResponse<LinkedInputPackageDto[]>> => {
    const searchParams = new URLSearchParams({
      businessCode: params.businessCode,
    });

    if (params.userId) {
      searchParams.append('UserId', params.userId);
    }
    if (params.env) {
      searchParams.append('Env', params.env);
    }else{
      searchParams.append('Env', resolveEnv());
    }
    if (params.id !== undefined && params.id !== null) {
      searchParams.append('Id', String(params.id));
    }

    const response = await API.get<ApiResponse<LinkedInputPackageDto[]>>(
      `/api/v2/wallet/linked-packages?${searchParams.toString()}`
    );
    return response.data;
  },

  initiateCommitmentPaymentForInputFinancing: async (
    params: InitiateCommitmentPaymentForInputFinancingParams,
    payload: InitiateCommitmentPaymentForInputFinancingPayload,
  ) => {
    const env = resolveEnv(params.env);
    const searchParams = new URLSearchParams({
      businessCode: params.businessCode,
      env,
      subscriptionId: String(params.subscriptionId),
      subscriberUserId: params.subscriberUserId,
    });
    const response = await API.post<ApiResponse<InputFinancingPaymentResult>>(
      `api/v2/input-financing/subscription/commitment/initiate-payment?${searchParams.toString()}`,
      payload,
    );
    return response.data;
  },

  /**
   * Records a repayment against an input financing subscription (wallet, bank transfer,
   * cash, gateway, produce, or POS — see `InputFinancingPaymentChannel`).
   * POST /api/v2/input-financing/subscription/record-repayment
   */
  recordRepaymentForInputFinancing: async (
    params: RecordRepaymentForInputFinancingParams,
    payload: RecordRepaymentForInputFinancingPayload,
  ) => {
    const env = resolveEnv(params.env);
    const searchParams = new URLSearchParams({
      businessCode: params.businessCode,
      env,
      subscriberUserId: params.subscriberUserId,
      subscriptionId: String(params.subscriptionId),
    });
    const response = await API.post<ApiResponse<InputFinancingPaymentResult>>(
      `api/v2/input-financing/subscription/record-repayment?${searchParams.toString()}`,
      payload,
    );
    return response.data;
  },

  // Get Agent Notification Preference
  getAgentNotificationPreference: async (env?: string, userId?: string) => {
    const query = new URLSearchParams();
    if (env) query.set('env', env);
    if (userId) query.set('userId', userId);
    const searchString = query.toString() ? `?${query.toString()}` : '';
    const response = await API.get<ApiResponse<any>>(
      `/api/v2/agent/notification-preference${searchString}`
    );
    return response.data;
  },

  // Update Agent Notification Preference
  updateAgentNotificationPreference: async (payload: any, env?: string) => {
    const query = new URLSearchParams();
    if (env) query.set('env', env);
    const searchString = query.toString() ? `?${query.toString()}` : '';
    const response = await API.post<ApiResponse<any>>(
      `/api/v2/agent/notification-preference${searchString}`,
      payload
    );
    return response.data;
  },
};
