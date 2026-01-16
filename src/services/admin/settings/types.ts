export interface BusinessWorkerModel{
    businessWorkerId: number;
    userId: string;
    businessId: number;
    email: string;
    phoneNumber: string;
    fullName: string;
    createdOn: string;
    roleName:string;
}
export interface WalletProvidersParameter {
  parameterId: number;
  providerId: number;
  key: string;
  value: string;
  description: string;
  env: number;
}

export interface WalletProviders {
  providerId: number;
  code: string;
  name: string;
  status: number;
  walletProviderParameters: WalletProvidersParameter[];
}
export interface BusinessWorkerModelResponse{
    data: BusinessWorkerModel[];
}
export interface WalletProvider {
 // id: number;
  defaultWalletProvider: string;
  currency: string;
  isDefault: boolean;
}
export interface OrganizationConfig {
  organizationCode: string;
  organizationName: string;
  walletProviderConfiguration: WalletProvider[];
  inputFinancingConfig: InputFinancingConfig[];
}
export interface SubscriptionConfig {
  requiresEquity: boolean;
  equityType: string;
  equityPercentage: number;
  cooperativeContributes: boolean;
  organizationContributes: boolean;
  financialPartnerContributes: boolean;
  contributionSplits: ContributionSplits;
  allowCooperativeSubscription: boolean;
  allowFarmerSelfSubscription: boolean;
  equityStaticFee: number;
  isEquityInPercentage: boolean;
  isEquityStaticFee: boolean;
}

 export interface DisbursementConfig {
  disbursementMode: string;
  disbursementTarget: string;
  requiresApprovalForDisbursement: boolean;
  usesInvoiceReference: boolean;
}

export interface RepaymentConfig {
  repaymentMode: string;
  expectedRepaymentPercentage: number;
  repaymentDurationInMonths: number;
  allowInstallments: boolean;
  isRepaymentInPercentage: boolean;
  isRepaymentStaticFee: boolean;
  repaymentStaticFee: number;
}
export interface Beneficiary {
  id: string;
  name: string;
}
export interface InputFinancingConfig {
  subscriptionConfig: SubscriptionConfig;
  disbursementConfig: DisbursementConfig;
  repaymentConfig: RepaymentConfig;
  bundleEnabled: boolean;
  isEnabled: boolean;
  id: number;
  configurationCode: string;
  configurationName:string;
  createdOn?: string;
}
export interface ContributionSplits {
  Cooperative?: number;
  Organization?: number;
  FinancialPartner?: number;
}

export interface Scheme {
schemeName: string,
    description: string,
    commodity: string,
    beneficiaryType: string,
    totalArea: number,
    totalValue: number,
    fundingSource: string,
    season: string,
    warehouseId: number,
    inputFinancingConfigurationId:number,
    isActive: boolean,
    unitValuePerHectare: number,
    repaymentStartDate: string,
    repaymentEndDate: string,
    subscriptionOpenDate: string,
    subscriptionCloseDate: string,
    configurationCode: string,
    id:number,
}

export interface Subscription {
  id: string;
  schemeName: string;
  amount: number;
  requiresEquity: boolean;
  status: "PendingPayment" | "Active" | "Completed" | "Cancelled";
  createdAt: string;
}
