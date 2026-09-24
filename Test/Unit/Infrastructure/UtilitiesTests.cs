using NomaOS.Onboarding.Infrastructure.Utilities;

namespace NomaOS.Test.Unit.Infrastructure;

public class UtilitiesTests
{
    // ── Provider status mapping (wallet / payment critical path) ───────────

    [Theory]
    [InlineData("success", "SUCCESS")]
    [InlineData("SUCCESSFUL", "SUCCESS")]
    [InlineData("completed", "SUCCESS")]
    [InlineData("failed", "FAILED")]
    [InlineData("error", "FAILED")]
    [InlineData("pending", "PENDING")]
    [InlineData("unexpected", "FAILED")]
    [InlineData(null, "FAILED")]
    public void MapStatus_MapsKnownAndUnknownProviderStatuses(string? input, string expected)
    {
        ProviderMapStatus.MapStatus(input!).Should().Be(expected);
    }

    // ── String helpers ─────────────────────────────────────────────────────

    [Fact]
    public void GetLast_ReturnsWholeValue_WhenRequestedLengthIsLonger()
    {
        "1234".GetLast(8).Should().Be("1234");
    }

    [Fact]
    public void GetLast_ReturnsRequestedSuffix()
    {
        "123456".GetLast(3).Should().Be("456");
    }

    // ── Hashing (auth / pin critical path) ─────────────────────────────────

    [Fact]
    public void ComputeSha256Hash_ReturnsKnownLowerCaseHash()
    {
        HashingHelper.ComputeSha256Hash("hello")
            .Should().Be("2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824");
    }

    [Fact]
    public void HashSecret_IsDeterministic_ForSameSecretAndSalt()
    {
        var salt = Enumerable.Range(0, 256).Select(i => (byte)i).ToArray();

        var hash = "1234".HashSecret(salt);

        hash.Should().NotBeNullOrWhiteSpace();
        "1234".HashSecret(salt).Should().Be(hash);
        "1234".EncryptTransactionPin(salt).Should().Be(hash);
    }

    [Fact]
    public void HashSecret_Differs_ForDifferentPins()
    {
        var salt = EncryptionUtil.GetSalt();
        "1234".HashSecret(salt).Should().NotBe("5678".HashSecret(salt));
    }

    [Fact]
    public void GetSalt_ReturnsNonEmptyRandomSalt()
    {
        var salt = EncryptionUtil.GetSalt();
        salt.Should().HaveCount(256);
        salt.Should().NotBeEquivalentTo(new byte[256]);
    }

    [Fact]
    public void MaskSensitiveNumber_HidesMiddleDigits()
    {
        EncryptionUtil.MaskSensitiveNumber("1234567890", visibleStart: 4, visibleEnd: 2)
            .Should().Be("1234****90");
    }

    [Fact]
    public void MaskSensitiveNumber_FullyMasks_WhenTooShort()
    {
        EncryptionUtil.MaskSensitiveNumber("1234", visibleStart: 4, visibleEnd: 2)
            .Should().Be("****");
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    public void MaskSensitiveNumber_ReturnsInput_WhenNullOrWhitespace(string? input)
    {
        EncryptionUtil.MaskSensitiveNumber(input!).Should().Be(input);
    }
}
