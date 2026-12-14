using NomaOS.Onboarding.Core.Models.Businesses;

namespace NomaOS.Test.Helpers;

/// <summary>Builds valid InputFinancingConfigurationModel instances for unit tests.</summary>
public static class FinancingConfigFactory
{
    public static InputFinancingConfigurationModel CreateValid(
        Action<InputFinancingConfigurationModel>? mutate = null)
    {
        var config = new InputFinancingConfigurationModel
        {
            ConfigurationName = "Test Config",
            SubscriptionConfig = new SubscriptionConfigModel
            {
                RequiresEquity = true,
                EquityType = "Cash",
                CooperativeContributes = true,
                OrganizationContributes = false,
                FinancialPartnerContributes = false,
                ContributionSplitJson = """{"MemberShip":100}""",
                AllowFarmerSelfSubscription = true,
                AllowCooperativeSubscription = false,
            },
            RepaymentConfig = new RepaymentConfigModel
            {
                ExpectedRepaymentPercentage = 100,
                RepaymentDurationInMonths = 12,
                IsRepaymentInPercentage = true,
                IsRepaymentStaticFee = false,
                AllowInstallments = true,
                RepaymentMode = "Cash",
            },
            DisbursementConfig = new DisbursementConfigModel
            {
                DisbursementMode = "Cash",
                DisbursementTarget = "Farmer",
                RequiresApprovalForDisbursement = true,
            },
        };

        mutate?.Invoke(config);
        return config;
    }
}
