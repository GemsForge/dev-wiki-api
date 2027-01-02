using System.Text.Json;
using DevWiki.Api.Endpoints;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace DevWiki.Api.Tests;

public sealed class HealthEndpointTests
{
    [Fact]
    public async Task HealthReturnsStatusVersionAndCommit()
    {
        var context = new DefaultHttpContext();
        using var services = new ServiceCollection().AddLogging().AddOptions().BuildServiceProvider();
        context.RequestServices = services;
        await using var body = new MemoryStream();
        context.Response.Body = body;

        await HealthEndpoints.Get().ExecuteAsync(context);

        body.Position = 0;
        using var document = await JsonDocument.ParseAsync(body);
        var health = document.RootElement;
        Assert.Equal(StatusCodes.Status200OK, context.Response.StatusCode);
        Assert.Equal("ok", health.GetProperty("status").GetString());
        Assert.Equal("dev-wiki-api", health.GetProperty("service").GetString());
        Assert.Matches(@"^\d+\.\d+\.\d+$", health.GetProperty("version").GetString());
        Assert.Matches("^([0-9a-f]{40}|unknown)$", health.GetProperty("commit").GetString());
    }

    [Theory]
    [InlineData("1.1.0+0123456789abcdef", "1.1.0", "0123456789abcdef")]
    [InlineData("1.1.0", "1.1.0", "unknown")]
    [InlineData("1.1.0+", "1.1.0", "unknown")]
    [InlineData(null, "unknown", "unknown")]
    public void DescribeSplitsTheStampedVersion(string? stamped, string version, string commit)
    {
        var health = HealthEndpoints.Describe(stamped);

        Assert.Equal(version, health.Version);
        Assert.Equal(commit, health.Commit);
    }
}
