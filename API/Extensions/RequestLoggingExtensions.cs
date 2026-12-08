using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Routing;
using NomaOS.Onboarding.API.Operations;
using Serilog;

namespace NomaOS.Onboarding.API.Extensions;

/// <summary>
/// One structured JSON event per HTTP request, emitted through Serilog request logging and rendered by
/// <see cref="OperationalLogging.SafeJsonFormatter"/>.
///
/// Privacy contract:
/// <list type="bullet">
///   <item>The raw request path is never logged. Serilog's middleware captures it as <c>RequestPath</c>,
///     which is deliberately absent from the formatter allowlist, so it cannot reach the output. Only
///     <c>RequestRoute</c> — the matched route template such as <c>/api/user/{id}</c> — is emitted, which
///     keeps identifiers and other path segments out of the event stream. This mirrors
///     <c>SafeSpanProcessor</c>, which strips <c>url.path</c> from spans for the same reason.</item>
///   <item>Headers, query strings, bodies and cookies are never read.</item>
///   <item>Probes and operator surfaces are excluded entirely so they cannot flood the event stream.</item>
/// </list>
/// </summary>
public static class RequestLoggingExtensions
{
    /// <summary>
    /// Must begin with <c>Operational:</c> — <see cref="OperationalLogging.SafeJsonFormatter"/> retains the
    /// literal text of operational templates only and replaces everything else with a fixed placeholder.
    /// </summary>
    public const string MessageTemplate =
        "Operational: http request {RequestMethod} {RequestRoute} responded {StatusCode} in {Elapsed:0.0000} ms";

    public const string OperationName = "http.request";
    public const string Unrouted = "unrouted";

    /// <summary>
    /// Registers request logging for business routes only. Placed after <c>UseRouting</c> so the matched
    /// endpoint is available for the route template.
    /// </summary>
    public static IApplicationBuilder UseNomaOsRequestLogging(this IApplicationBuilder app) =>
        app.UseWhen(ShouldLog, branch => branch.UseSerilogRequestLogging(options =>
        {
            options.MessageTemplate = MessageTemplate;
            options.EnrichDiagnosticContext = Enrich;
        }));

    /// <summary>True when a request should produce a request-completion event.</summary>
    public static bool ShouldLog(HttpContext context) =>
        !OperationalConfiguration.IsProbe(context.Request.Path) &&
        !OperationalConfiguration.ExcludeTrace(context.Request.Path);

    public static void Enrich(IDiagnosticContext diagnosticContext, HttpContext httpContext)
    {
        diagnosticContext.SetProperty("RequestRoute", RouteTemplateOf(httpContext));
        diagnosticContext.SetProperty("Operation", OperationName);
    }

    /// <summary>
    /// The matched route template, normalised to a single leading slash and no trailing slash.
    /// Returns <see cref="Unrouted"/> when no endpoint matched (404s and pre-routing failures), which is
    /// itself useful signal without disclosing the requested path.
    /// </summary>
    public static string RouteTemplateOf(HttpContext httpContext)
    {
        var raw = (httpContext.GetEndpoint() as RouteEndpoint)?.RoutePattern.RawText;
        return string.IsNullOrWhiteSpace(raw) ? Unrouted : "/" + raw.Trim('/');
    }
}
