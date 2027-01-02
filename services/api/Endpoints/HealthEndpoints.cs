using System.Reflection;

namespace DevWiki.Api.Endpoints;

/// <summary>What the health endpoint returns. The web app reads <see cref="Version"/> on load (#61).</summary>
/// <param name="Status">"ok" whenever the API can answer.</param>
/// <param name="Service">Name of this service.</param>
/// <param name="Version">API version, from <c>&lt;Version&gt;</c> in DevWiki.Api.csproj.</param>
/// <param name="Commit">Full SHA of the Git commit this build came from, or "unknown" when it was built outside a Git checkout.</param>
public sealed record HealthResponse(string Status, string Service, string Version, string Commit);

public static class HealthEndpoints
{
    private static readonly HealthResponse Current = Describe(typeof(HealthEndpoints).Assembly
        .GetCustomAttribute<AssemblyInformationalVersionAttribute>()?.InformationalVersion);

    public static IResult Get() => Results.Ok(Current);

    /// <summary>
    /// Splits the version the .NET SDK stamps into each build, "version+commit". The SDK adds the commit
    /// by itself when the project is built from a Git checkout.
    /// </summary>
    public static HealthResponse Describe(string? informationalVersion)
    {
        var parts = (informationalVersion ?? string.Empty).Split('+', 2);
        var version = parts[0].Length > 0 ? parts[0] : "unknown";
        var commit = parts.Length == 2 && parts[1].Length > 0 ? parts[1] : "unknown";
        return new HealthResponse("ok", "dev-wiki-api", version, commit);
    }
}
