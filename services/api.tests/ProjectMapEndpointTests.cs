using System.Text.Json;
using Dapper;
using DevWiki.Api.Data;
using DevWiki.Api.Endpoints;
using Microsoft.AspNetCore.Http;
using Microsoft.Data.Sqlite;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace DevWiki.Api.Tests;

public sealed class ProjectMapEndpointTests
{
    [Fact]
    public async Task WebApiMapHasTheSixOrderedPartsEachLinkedToAStoredConcept()
    {
        await using var database = await TestDatabase.CreateAsync();

        var map = await database.Repository.GetMapAsync("web-api");

        Assert.NotNull(map);
        Assert.Equal(1, map.SchemaVersion);
        Assert.Equal(new[] { "Request", "Entry point", "Routing", "Logic", "Data", "Response" }, map.Parts.Select(part => part.Name));
        Assert.Equal(Enumerable.Range(1, 6), map.Parts.Select(part => part.Order));
        foreach (var part in map.Parts)
            Assert.NotNull(await database.Repository.GetConceptAsync(part.ConceptId));
    }

    [Fact]
    public async Task WebApiMapLinksPartsIncludingAlternativeRoutesForTheSameConcept()
    {
        await using var database = await TestDatabase.CreateAsync();

        var map = (await database.Repository.GetMapAsync("web-api"))!;
        var partIds = map.Parts.Select(part => part.Id).ToHashSet();

        Assert.All(map.Links, link =>
        {
            Assert.Contains(link.FromPartId, partIds);
            Assert.Contains(link.ToPartId, partIds);
            Assert.Contains(link.Kind, new[] { "primary", "alternative" });
        });
        var primaryPath = map.Links.Where(link => link.Kind == "primary").Select(link => (link.FromPartId, link.ToPartId)).ToArray();
        for (var index = 1; index < map.Parts.Count; index++)
            Assert.Contains((map.Parts[index - 1].Id, map.Parts[index].Id), primaryPath);
        var alternative = Assert.Single(map.Links, link => link.Id == "routing-to-logic-controller");
        var primary = Assert.Single(map.Links, link => link.Id == "routing-to-logic");
        Assert.Equal("alternative", alternative.Kind);
        Assert.Equal(primary.ConceptId, alternative.ConceptId);
        Assert.Equal((primary.FromPartId, primary.ToPartId), (alternative.FromPartId, alternative.ToPartId));
    }

    [Fact]
    public async Task GetByProjectTypeReturnsTheMapAsJson()
    {
        await using var database = await TestDatabase.CreateAsync();

        var response = await ExecuteAsync(await ProjectMapEndpoints.GetByProjectTypeAsync("web-api", database.Repository, CancellationToken.None));
        using var document = JsonDocument.Parse(response.Body);

        Assert.Equal(StatusCodes.Status200OK, response.StatusCode);
        Assert.Equal("web-api", document.RootElement.GetProperty("projectType").GetString());
        Assert.Equal(6, document.RootElement.GetProperty("parts").GetArrayLength());
        Assert.Equal("http-request", document.RootElement.GetProperty("parts")[0].GetProperty("conceptId").GetString());
        Assert.Contains(document.RootElement.GetProperty("links").EnumerateArray(), link => link.GetProperty("kind").GetString() == "alternative");
    }

    [Fact]
    public async Task GetByProjectTypeReturnsNotFoundForAnUnknownType()
    {
        await using var database = await TestDatabase.CreateAsync();

        var response = await ExecuteAsync(await ProjectMapEndpoints.GetByProjectTypeAsync("mobile-app", database.Repository, CancellationToken.None));
        using var document = JsonDocument.Parse(response.Body);

        Assert.Equal(StatusCodes.Status404NotFound, response.StatusCode);
        Assert.Equal("Project map not found.", document.RootElement.GetProperty("message").GetString());
    }

    [Fact]
    public async Task ReinitializingKeepsAnAuthorsCustomizedMap()
    {
        await using var database = await TestDatabase.CreateAsync();
        var options = new JsonSerializerOptions(JsonSerializerDefaults.Web);
        var map = (await database.Repository.GetMapAsync("web-api"))!;
        await using (var connection = new SqliteConnection(database.ConnectionString))
        {
            await connection.OpenAsync();
            await connection.ExecuteAsync("UPDATE ProjectMaps SET DocumentJson = @Document WHERE ProjectType = 'web-api'",
                new { Document = JsonSerializer.Serialize(map with { Title = "My web API" }, options) });
        }

        await database.Repository.InitializeAsync();

        Assert.Equal("My web API", (await database.Repository.GetMapAsync("web-api"))!.Title);
    }

    [Fact]
    public async Task GetByProjectTypeRejectsAnUnsupportedSchemaVersion()
    {
        await using var database = await TestDatabase.CreateAsync();
        await using (var connection = new SqliteConnection(database.ConnectionString))
        {
            await connection.OpenAsync();
            await connection.ExecuteAsync("UPDATE ProjectMaps SET SchemaVersion = 99 WHERE ProjectType = 'web-api'");
        }

        var response = await ExecuteAsync(await ProjectMapEndpoints.GetByProjectTypeAsync("web-api", database.Repository, CancellationToken.None));

        Assert.Equal(StatusCodes.Status422UnprocessableEntity, response.StatusCode);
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
        public string ConnectionString { get; }
        public WikiContentRepository Repository { get; }

        private TestDatabase(string directory)
        {
            this.directory = directory;
            ConnectionString = $"Data Source={Path.Combine(directory, "maps.db")};Pooling=False";
            Repository = new WikiContentRepository(ConnectionString);
        }

        public static async Task<TestDatabase> CreateAsync()
        {
            var directory = Path.Combine(Path.GetTempPath(), $"dev-wiki-map-tests-{Guid.NewGuid():N}");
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
