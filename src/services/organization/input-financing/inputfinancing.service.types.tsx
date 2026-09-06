import { ApprovalState } from '@/utils/functions/Enums';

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
    inputFinancingCategoryId: number;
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
        description: string | null;
        amount: number;
    }[];
    totalPackageValue: number;
    commitmentRequired: boolean;
    repaymentRequired: boolean;
    /** Null when commitment is not required or type was not captured. */
    commitmentType: number | null;
    /** Null when commitment is not required or value was not captured. */
    commitmentValue: number | null;
    /** Null when repayment is not required. */
    paybackWalletId: number | null;
    /** Null when repayment is not required. */
    repaymentFrequency: number | null;
    /** Null when repayment is not required. */
    repaymentDuration: number | null;
    /** Null when repayment is not required. */
    repaymentGracePeriod: string | null;
    /** Null when repayment is not required. */
    repaymentModel: number | null;
    /** Null when repayment is not required. */
    repaymentValue: number | null;
    riskCategory: number;
    totalFinancingValue: number;
}

/**
 * Partial financial update payload for PATCH `/update-package`.
 * Date-only flows send the relevant start/end pair; other fields are reserved for later reconfigure work.
 */
/** Payload for updating a single repayment installment due date on a package. */
export type UpdatePackageInstallmentDueDatePayload = {
    dueDate: string;
};

export type UpdatePackageFinancialPayload = {
    commitmentRequired?: boolean;
    commitmentType?: number;
    commitmentValue?: number;
    commitmentPaymentStartDate?: string;
    commitmentPaymentEndDate?: string;
    repaymentRequired?: boolean;
    repaymentFrequency?: number;
    repaymentDuration?: number;
    repaymentStartDate?: string;
    repaymentEndDate?: string;
    repaymentGracePeriod?: string;
    repaymentModel?: number;
    repaymentValue?: number;
    riskCategory?: number;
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
            /** 1 = StaticFee, 2 = PercentageOfTotalValue, 3 = Custom */
            commitmentType?: number;
            commitmentTypeLabel?: string;
            /** Absolute commitment amount in Naira */
            commitmentValue: number;
            /** Commitment as percent of total value, e.g. 5.00 = 5% */
            commitmentPercentage?: number;
            repaymentValue: number;
            commitmentPaymentStartDate: string;
            commitmentPaymentEndDate: string;
            repaymentStartDate: string;
            repaymentEndDate: string;
            repaymentGracePeriod: string;
            repaymentModel: string;
            riskCategory: string;
            repaymentPeriod: string;
        };
        repaymentWallet: {
            walletId: number;
            walletProvider: string;
            walletName: string;
            walletNumber: string;
        };
        packageInputs: {
            inputType: string;
            inputId: number;
            organizationProductId: number;
            quantity: number;
            unitCost: number;
            totalCost: number;
        }[];
        additionalCosts: {
            id: number;
            name: string;
            amount: number;
        }[];
        repaymentBreakdown: {
            installmentNumber: number;
            dueDate: string;
            amountToPay: number;
            gracePeriodDeadline: string;
        }[];
    };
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

export type ChangeAdditionalCostPayload = {
    amount: number;
    name: string;
    description?: string | null;
    type?: number;
    id: number;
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
        roi: number;
        packageId: number;
        subscriptionId: number;
        subscriberUserId: string;
        subscriberName: string;
        subscriptionType: number;
        subscriptionTypeName: string;
        riskLevel: string;
        createdBy: string;
        location: string;
        packageName: string;
        repaymentMethod: string;
        commitmentBalance: number;
        commitmentValue: number;
        totalFinancingValue: number;
        subscribedOn: string;
        rejectedOn: string;
        commitmentStatus: string;
        subscriptionStatus: string;
        subscriptionStatusName: string;
        commitment: number | null;
        repayment: number | null;
        totalRepaymentValue: number;
        repaymentBalance: number;
        commitmentPaid: number;
        crop?: string;
        season?: string;
        enrolledBy?: string;
        packageValue?: number;
        equityRequired?: number;
        repaymentDuration?: string;
        dateEnrolled?: string;
        approvedDate?: string;
        approvedOn?: string;
        amountPaid?: number;
        balanceToPay?: number;
        deadline?: string;
        commitmentPaymentDeadline?: string;
        paymentDate?: string;
        totalPackageValue?: number;
        inputRelease?: string;
        collectionLocation?: string;
        inputValue?: number;
        totalRepayable?: number;
        releaseDate?: string;
        repaymentStart?: string;
        dueDate?: string;
        outstanding?: number;
        nextPayment?: number;
        amountRepaid?: number;
        completionDate?: string;
        rejectionDate?: string;
        rejectionReason?: string;
        /** Days remaining on the commitment payment window, when provided by the list API. */
        commitmentDaysLeft?: number;
        /** Recovery rate percentage (0–100), when provided by the list API. */
        recoveryRate?: number;
        /** Next repayment due date, when provided by the list API. */
        nextDueDate?: string;
        /** Completion date for completed subscriptions, when provided by the list API. */
        completedOn?: string;
        /** Enrolling agent name, when provided by the list API. */
        agent?: string;
        /** Days overdue on repayment, when provided by the list API. */
        daysOverdue?: number;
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
        inputBreakdown: {
            inputName: string;
            quantity: number;
            unitCost: number;
            unitPrice?: number;
            totalCost: number;
        }[] | null;
        additionalCosts: {
            name: string;
            amount: number;
        }[] | null;
        subscriber: {
            name: string;
            type: string;
            agent: string;
            location: string;
            verificationStatus: string;
            enrollmentDate: string;
            package: string;
            warehouseAssigned: string;
            releaseDate?: string;
            completionDate?: string;
            totalDuration?: string;
        };
        package: {
            packageName?: string;
            totalValue: number;
            commitmentRequired: boolean;
            commitmentValue: number;
            repaymentValue: number;
            repaymentDuration: string;
            repaymentModel: string;
            riskCategory: string;
        } | null;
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
        };
        repaymentHistory: {
            paymentDate: string;
            amountPaid: number;
            paymentMethod: string;
            recordedBy: string;
        }[];
        commitmentPaymentHistory: {
            paymentDate: string;
            amountPaid: number;
            paymentMethod: string;
            recordedBy: string;
        }[];
        /** Completed-status installment schedule when provided by the API. */
        repaymentBreakdown?: {
            installment: number;
            dueDate: string;
            amount: number;
            gracePeriod: string;
        }[] | null;
        /** Completed-status ledger entries when provided by the API. */
        ledgerHistory?: {
            date: string;
            type: string;
            channel: string;
            amount: number;
            balanceAfter: number;
            receiptUrl?: string | null;
        }[] | null;
    };
    code: string;
    traceId: string;
    count: number;
    pageNumber: number;
    pageSize: number;
    totalPages: number;
    errors: string | null;
}

/**
 * Body for subscription review approve/reject.
 * Maps to backend ApprovalState: Approved = 1, Rejected = 2.
 */
export type ApproveSubscriberForInputFinancingPayload = {
    approvalState: ApprovalState;
    rejectionReason: string;
};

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

export type ReviewSubscriptionForInputFinancingResponse = {
    succeeded: boolean;
    message: string;
    data: {
        subscriber: {
            name: string;
            type: string;
            agent: string;
            location: string | null;
            verificationStatus: string;
            enrollmentDate: string;
        };
        package: {
            packageName: string;
            totalValue: number;
            commitmentRequired: boolean;
            commitmentValue: number;
            repaymentDuration: string | null;
            repaymentModel: string | null;
            riskCategory: string | null;
        };
    } | null;
    code: string;
    traceId: string;
    count: number | null;
    pageNumber: number | null;
    pageSize: number | null;
    totalPages: number | null;
    errors: string | null;
}

export type InitiateCommitmentPaymentPayload = {
    amount: number;
    walletProviderId: number;
    /** Backend `PaidFromAccount`: Subscriber = 1, CurrentUser = 2. */
    paidFromAccount: 1 | 2;
}

/** Single row from the subscription repayment ledger endpoint. */
export type RepaymentLedgerItem = {
    date: string;
    type: string;
    channel: string;
    amount: number;
    balanceAfter: number;
    reference: string;
};

/** Paginated response for GET subscription/repayment-ledger. */
export type GetRepaymentLedgerResponse = {
    succeeded: boolean;
    message: string;
    data: RepaymentLedgerItem[];
    code: string;
    traceId: string | null;
    count: number;
    pageNumber: number;
    pageSize: number;
    totalPages: number;
    errors: string | null;
};

/** Single installment row from the subscription repayment schedule endpoint. */
export type RepaymentScheduleItem = {
    scheduleId: number;
    installmentNumber: number;
    dueDate: string;
    expectedAmount: number;
    amountPaid: number;
    outstandingAmount: number;
    penaltyAccrued: number;
    penaltyPaid: number;
    penaltyOutstanding: number;
    isWithinGracePeriod: boolean;
    /** Installment payment status — API may return a label string or numeric code. */
    status: string | number;
    requiresReminder: boolean;
};

/** Paginated response for GET subscription/repayment-schedule. */
export type GetRepaymentScheduleResponse = {
    succeeded: boolean;
    message: string;
    data: RepaymentScheduleItem[];
    code: string;
    traceId: string | null;
    count: number;
    pageNumber: number;
    pageSize: number;
    totalPages: number;
    errors: string | null;
};

/** Produce-repayment details for POST subscription/record-repayment. */
export type RecordRepaymentProduceDetails = {
    organizationProductId: number;
    locationId: number;
    quantityBrought: number;
    grade: string;
    latitude: number;
    longitude: number;
    /** Market price per unit (e.g. per KG); used with quantity to value the repayment. */
    marketPricePerUnit: number;
};

/**
 * Body for POST subscription/record-repayment.
 * Wallet uses walletProviderId + date; Produce uses produceDetails (+ optional produceImage multipart).
 */
export type RecordRepaymentPayload = {
    amount: number;
    paymentChannel: number;
    walletProviderId?: number;
    produceDetails?: RecordRepaymentProduceDetails;
    reference?: string;
    date?: string;
};

/** Single document row from GET subscription/documents. */
export type SubscriptionDocumentItem = {
    id: number;
    subscriptionId: number;
    type: number;
    fileName: string;
    filePath: string;
    key: string;
    uploadedOn: string;
    /** Optional size in bytes or a preformatted size string when provided by the API. */
    fileSize?: number | string | null;
};

/** Response for GET subscription/documents. */
export type GetSubscriptionDocumentsResponse = {
    succeeded: boolean;
    message: string;
    data: SubscriptionDocumentItem[];
    code: string;
    traceId: string | null;
    count: number | null;
    pageNumber: number | null;
    pageSize: number | null;
    totalPages: number | null;
    errors: string | null;
};

/** Multipart payload for releasing/disburseing input package to a subscriber. */
export type DisburseInputForInputFinancingPayload = {
    warehouseId: number;
    nin: string;
    userImage: File;
    latitude: number;
    longitude: number;
}