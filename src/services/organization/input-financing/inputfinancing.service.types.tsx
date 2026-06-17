export type CreateEOPPayload = {
    name: string;
    crop: string;
    season: string;
    landSize: number;
    expectedYield: number;
    expectedMarketPrice: number;
    unitOfMeasure: string;
    costItems: {
        name: string;
        quantity: number;
        unitCost: number;
        organizationProductId: number;
    }[];
}

export type CreatePackagePayload = {
    name: string;
    inputFinancingConfigurationId: number;
    subScriptionType: number;
    inputTarget: string;
    inputSeason: string;
    packageStructure: number;
    inputPackageItems: {
        quantity: number;
        unitCost: number;
        organizationProductId: number;
    }[];
    additionalCosts: {
        name: string;
        description: string;
        amount: number;
        type: number;
    }[];
    totalPackageValue: number;
    commitmentRequired: boolean;
    commitmentType: number;
    commitmentValue: number;
    paybackWalletId: number;
    repaymentRequired: boolean;
    repaymentValue: number;
    repaymentModel: number;
    repaymentFrequency: number;
    riskCategory: number;
    currency: string;
    totalFinancingValue: number;
}

export type CreatePackageResponse = {
    succeeded: boolean;
    message: string;
    data: boolean;
    errors: string | null;
    traceId: string;
}

export type GetPackagesResponse = {
    succeeded: boolean;
    message: string;
    data: {
        id: number;
        name: string;
        financingCategory: string;
        inputTarget: string;
        totalFinancingValue: number;
        commitmentValue: number;
        repaymentModel: string;
        riskCategory: string;
        subscribers: number;
        isActive: boolean;
        subscriberType: string;
    }[];
    code: string;
    traceId: string;
    count: number;
    pageSize: number;
    pageNumber: number;
    totalPages: number;
    errors: string | null;
}

export type GetPackagesDetailsResponse = {

    succeeded: boolean;
    message: string;
    data: {
        walletProviderId: number;
        isActive: boolean;
        id: number;
        name: string;
        financingCategory: string;
        inputTarget: string;
        inputSeason: string;
        subscriptionType: string;
        isRepaymentWalletConfigured: boolean;
        financialStructure: {
            totalFinancingValue: number;
            commitmentRequired: boolean;
            commitmentValue: number;
            repaymentValue: number;
            commitmentPaymentStartDate: string;
            commitmentPaymentEndDate: string;
            repaymentStartDate: string;
            repaymentEndDate: string;
            repaymentGracePeriod: string;
            repaymentModel: string;
            riskCategory: string;
            repaymentPeriod: string;
        },
        repaymentWallet: null,
        packageInputs:
        {
            inputType: string;
            inputId: number;
            organizationProductId: number;
            quantity: number;
            unitCost: number;
            totalCost: number;
        }[]
        ,
        additionalCosts:
        {
            name: string;
            amount: number;
        }[]


    },
    code: string;
    traceId: string;
    count: number;
    pageNumber: number;
    pageSize: number;
    totalPages: number;
    errors: string | null;
}

export type ChangePackageInputPayload = {

    organizationProductId: number;
    quantity: number;
    unitCost: number;
    unitOfMeasure: string;
}

export type ActionResponse = {
    succeeded: boolean;
    message: string;
    data: boolean;
    code: string;
    traceId: string;
}

export type AddSubscriberToInputPackagePayload = {
    subscriberUserId: string;
    packageId: number;
    subscriberType: number;
}

export type GetSubscribersForInputFinancingResponse = {
    succeeded: boolean;
    message: string;
    data: {
        packageId: number;
        subscriptionId: number;
        subscriberUserId: string;
        subscriberName: string;
        subscriptionType: number;
        createdBy: string;
        location: string;
        packageName: string;
        commitmentValue: number;
        totalFinancingValue: number;
        subscribedOn: string;
        commitmentStatus: string;
        status: number;
        commitment: number | null;
        repayment: number | null;
    }[];
    code: string;
    traceId: string;
    count: number;
    pageNumber: number;
    pageSize: number;
    totalPages: number;
    errors: string | null;
}

export type GetSubscriptionDetailForInputFinancingResponse = {

    succeeded: boolean;
    message: string;
    data: {
        subscriber: {
            name: string;
            type: string;
            agent: string;
            location: string;
            verificationStatus: string;
            enrollmentDate: string;
        },
        package: {
            name?: string;
            packageName?: string;
        } | null,
        financingSnapshot: {
            totalFinancedValue: number;
            commitmentPaid: number;
            commitmentAmountRequired: number;
            commitmentOutstandingBalance: number;
            repaymentRequired: boolean;
            commitmentRequired: boolean;
            commitmentDaysLeft: number;
            totalRepaidAmount: number;
            totalRepaymentRequired: number;
            totalRepaymentBalance: number;
            repaymentDaysLeft: number;
            repaymentDuration: string;
            repaymentModel: string;
            riskCategory: string;
        },
        repaymentHistory: {
            paymentDate: string;
            amountPaid: number;
            paymentMethod: string;
            recordedBy: string;
        }[]
    },
    code: string;
    traceId: string;
    count: number;
    pageNumber: number;
    pageSize: number;
    totalPages: number;
    errors: string | null;

}

/* 
ApprovalState:
1 = Approved
2 = Rejected
*/
export type ApproveSubscriberForInputFinancingPayload = {
    approvalState: number;
    rejectionReason: string;
}

export type GetInputFinancingDashboardResponse = {
    succeeded: boolean;
    message: string;
    data: {
        totalFinancedValue: number;
        totalAmountRepaid: number;
        totalCommitted: number;
        totalOutstandingBalance: number;
        recoveryRate: number;
        totalActivePackages: number;
    };
    code: string;
    traceId: string;
    count: number;
    pageNumber: number;
    pageSize: number;
    totalPages: number;
    errors: string | null;
}


