namespace Agrovesto.Backend.Infrastructure.Utilities;

public static class StringExtensions
{
    /// <summary>Returns the last <paramref name="count"/> characters of a string.</summary>
    public static string GetLast(this string value, int count)
    {
        ArgumentNullException.ThrowIfNull(value);
        ArgumentOutOfRangeException.ThrowIfNegative(count);

        if (count == 0)
        {
            return string.Empty;
        }

        return value.Length <= count ? value : value[^count..];
    }
}
