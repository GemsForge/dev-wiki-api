using System.Text.Json;
using DevWiki.Api.Data;
using DevWiki.Api.Endpoints;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace DevWiki.Api.Tests;

public sealed class WikiTopicEndpointTests
{
    [Fact]
    public async Task GetBySlugReturnsTheProgramEntryPointTopicFromTheRepository()
    {
        await using var database = await TestDatabase.CreateAsync();

        var result = await WikiTopicEndpoints.GetBySlugAsync(
            "program-entry-point", database.Repository, CancellationToken.None);
        var response = await ExecuteAsync(result);
        using var document = JsonDocument.Parse(response.Body);

        Assert.Equal(StatusCodes.Status200OK, response.StatusCode);
        Assert.Equal("program-entry-point", document.RootElement.GetProperty("slug").GetString());
        Assert.Equal("What belongs in Program.cs?", document.RootElement.GetProperty("title").GetString());
        Assert.Equal(3, document.RootElement.GetProperty("sections").GetArrayLength());
    }

    [Fact]
    public async Task GetBySlugReturnsTheDocumentedNotFoundResponseForAnUnknownTopic()
    {
        await using var database = await TestDatabase.CreateAsync();

        var result = await WikiTopicEndpoints.GetBySlugAsync(
            "unknown-topic", database.Repository, CancellationToken.None);
        var response = await ExecuteAsync(result);
        using var document = JsonDocument.Parse(response.Body);

        Assert.Equal(StatusCodes.Status404NotFound, response.StatusCode);
        Assert.Equal("Learning topic not found.", document.RootElement.GetProperty("message").GetString());
    }

    private static async Task<(int StatusCode, string Body)> ExecuteAsync(IResult result)
    {
        var context = new DefaultHttpContext();
        using var services = new ServiceCollection().AddLogging().AddOptions().BuildServiceProvider();
        context.RequestServices = services;
        await using var body = new MemoryStream();
        context.Response.Body = body;
        await result.ExecuteAsync(context);
        body.Position = 0;
        using var reader = new StreamReader(body);
        return (context.Response.StatusCode, await reader.ReadToEndAsync());
    }

    private sealed class TestDatabase : IAsyncDisposable
    {
        private readonly string directory;
        public WikiContentRepository Repository { get; }

        private TestDatabase(string directory)
        {
            this.directory = directory;
            Repository = new WikiContentRepository($"Data Source={Path.Combine(directory, "topics.db")}");
        }

        public static async Task<TestDatabase> CreateAsync()
        {
            var directory = Path.Combine(Path.GetTempPath(), $"dev-wiki-topic-tests-{Guid.NewGuid():N}");
            Directory.CreateDirectory(directory);
            var database = new TestDatabase(directory);
            await database.Repository.InitializeAsync();
            return database;
        }

        public ValueTask DisposeAsync()
        {
            if (Directory.Exists(directory)) Directory.Delete(directory, recursive: true);
            return ValueTask.CompletedTask;
        }
    }
}
