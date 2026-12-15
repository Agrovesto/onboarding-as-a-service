using NomaOS.Onboarding.Infrastructure.Utilities;
using NomaOS.Test.Helpers;

namespace NomaOS.Test.Unit.Infrastructure;

/// <summary>
/// Critical path: financing configuration validation guards disbursement / repayment state.
/// </summary>
public class ConfigurationValidatorTests
{
    [Fact]
    public void ValidateConfiguration_AcceptsCompatibleConfiguration()
    {
        var result = ConfigurationValidator.ValidateConfiguration(FinancingConfigFactory.CreateValid());

        result.IsValid.Should().BeTrue();
        result.Message.Should().Be("Configuration is valid.");
    }

    [Fact]
    public void ValidateConfiguration_RejectsNullConfiguration()
    {
        var result = ConfigurationValidator.ValidateConfiguration(null!);

        result.IsValid.Should().BeFalse();
        result.Message.Should().Be("Configuration cannot be null.");
    }

    [Theory]
    [InlineData("{invalid json", "Invalid JSON format")]
    [InlineData("{}", "missing or empty")]
    [InlineData("""{"MemberShip":50}""", "must equal 100%")]
    [InlineData("""{"Unknown":100}""", "Invalid contributors")]
    public void ValidateConfiguration_RejectsInvalidContributionSplits(string split, string expectedMessage)
    {
        var config = FinancingConfigFactory.CreateValid(c =>
        {
            c.SubscriptionConfig.ContributionSplitJson = split;
        });

        var result = ConfigurationValidator.ValidateConfiguration(config);

        result.IsValid.Should().BeFalse();
        result.Message.Should().Contain(expectedMessage);
    }

    [Fact]
    public void ValidateConfiguration_DoesNotRequireSplit_WhenEquityIsNotRequired()
    {
        var config = FinancingConfigFactory.CreateValid(c =>
        {
            c.SubscriptionConfig.RequiresEquity = false;
            c.SubscriptionConfig.ContributionSplitJson = null;
        });

        ConfigurationValidator.ValidateConfiguration(config).IsValid.Should().BeTrue();
    }

    [Theory]
    [InlineData(0, 12, true, false, true, "Cash", "greater than zero")]
    [InlineData(100, 0, true, false, true, "Cash", "at least one month")]
    [InlineData(100, 12, true, true, true, "Cash", "both percentage-based and static fee")]
    [InlineData(100, 12, false, false, false, "Cash", "At least one repayment option")]
    [InlineData(100, 12, true, false, true, "Crypto", "Invalid repayment mode")]
    public void ValidateConfiguration_RejectsInvalidRepaymentRules(
        decimal percentage,
        long duration,
        bool percentageEnabled,
        bool staticFeeEnabled,
        bool installments,
        string mode,
        string expectedMessage)
    {
        var config = FinancingConfigFactory.CreateValid(c =>
        {
            c.RepaymentConfig.ExpectedRepaymentPercentage = percentage;
            c.RepaymentConfig.RepaymentDurationInMonths = duration;
            c.RepaymentConfig.IsRepaymentInPercentage = percentageEnabled;
            c.RepaymentConfig.IsRepaymentStaticFee = staticFeeEnabled;
            c.RepaymentConfig.AllowInstallments = installments;
            c.RepaymentConfig.RepaymentMode = mode;
            if (staticFeeEnabled)
            {
                c.RepaymentConfig.RepaymentStaticFee = 0; // force static-fee amount failure when both on
            }
        });

        var result = ConfigurationValidator.ValidateConfiguration(config);

        result.IsValid.Should().BeFalse();
        result.Message.Should().Contain(expectedMessage);
    }

    [Fact]
    public void ValidateConfiguration_RejectsDisbursement_ThatDoesNotMatchSubscriptionTarget()
    {
        var config = FinancingConfigFactory.CreateValid(c =>
        {
            c.DisbursementConfig.DisbursementTarget = "MemberShip";
            // AllowFarmerSelfSubscription=true, AllowCooperativeSubscription=false by default
        });

        var result = ConfigurationValidator.ValidateConfiguration(config);

        result.IsValid.Should().BeFalse();
        result.Message.Should().Contain("cooperative subscription");
    }

    [Fact]
    public void ValidateConfiguration_Rejects_BothFarmerAndCooperativeSubscription()
    {
        var config = FinancingConfigFactory.CreateValid(c =>
        {
            c.SubscriptionConfig.AllowFarmerSelfSubscription = true;
            c.SubscriptionConfig.AllowCooperativeSubscription = true;
            c.DisbursementConfig.DisbursementMode = "Cash";
        });

        var result = ConfigurationValidator.ValidateConfiguration(config);

        result.IsValid.Should().BeFalse();
        result.Message.Should().Contain("both farmer and cooperative");
    }

    [Fact]
    public void ValidateConfiguration_RejectsInvalidDisbursementMode()
    {
        var config = FinancingConfigFactory.CreateValid(c =>
        {
            c.DisbursementConfig.DisbursementMode = "Crypto";
        });

        var result = ConfigurationValidator.ValidateConfiguration(config);

        result.IsValid.Should().BeFalse();
        result.Message.Should().Contain("Invalid disbursement mode");
    }

    [Fact]
    public void ValidateConfiguration_RejectsStaticFee_WhenAmountIsZero()
    {
        var config = FinancingConfigFactory.CreateValid(c =>
        {
            c.RepaymentConfig.IsRepaymentInPercentage = false;
            c.RepaymentConfig.IsRepaymentStaticFee = true;
            c.RepaymentConfig.RepaymentStaticFee = 0;
            c.RepaymentConfig.AllowInstallments = false;
        });

        var result = ConfigurationValidator.ValidateConfiguration(config);

        result.IsValid.Should().BeFalse();
        result.Message.Should().Contain("Static fee amount");
    }
}
