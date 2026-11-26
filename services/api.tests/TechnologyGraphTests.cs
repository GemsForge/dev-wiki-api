using System.Text.Json;
using Dapper;
using DevWiki.Api.Content;
using DevWiki.Api.Data;
using DevWiki.Api.Endpoints;
using Microsoft.AspNetCore.Http;
using Microsoft.Data.Sqlite;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace DevWiki.Api.Tests;

public sealed class TechnologyGraphTests
{
    private static readonly IReadOnlyDictionary<string, IReadOnlySet<string>> PartIds = new Dictionary<string, IReadOnlySet<string>>
    {
        ["web-api"] = SeedProjectMaps.WebApi.Parts.Select(part => part.Id).ToHashSet()
    };

    [Fact]
    public async Task NextJsImpliesReactAndFillsRouting()
    {
        await using var database = await TestDatabase.CreateAsync();

        var nextjs = (await database.Repository.GetTechnologyAsync("nextjs"))!;

        Assert.Contains(nextjs.Implies, relation => relation.TechnologyKey == "react-typescript");
        Assert.Contains(nextjs.Fills, fill => fill is { ProjectType: "web-api", PartId: "routing" });
        Assert.NotEmpty(nextjs.PairsWith);
    }

    [Fact]
    public async Task GraphIsValidCoversEveryStackOptionAndFillsEveryMapPart()
    {
        await using var database = await TestDatabase.CreateAsync();

        var graph = await database.Repository.GetTechnologiesAsync();

        Assert.Empty(TechnologyRules.Validate(graph, PartIds));
        Assert.Subset(graph.Select(technology => technology.Key).ToHashSet(), StackCatalog.All.Select(stack => stack.Key).ToHashSet());
        var filled = graph.SelectMany(technology => technology.Fills).Select(fill => fill.PartId).ToHashSet();
        Assert.Subset(filled, PartIds["web-api"].ToHashSet());
    }

    [Fact]
    public async Task EndpointsReturnTheGraphAndNotFoundForUnknownKeys()
    {
        await using var database = await TestDatabase.CreateAsync();

        var all = await ExecuteAsync(await TechnologyEndpoints.GetAllAsync(database.Repository, CancellationToken.None));
        var dapper = await ExecuteAsync(await TechnologyEndpoints.GetByKeyAsync("dapper", database.Repository, CancellationToken.None));
        var missing = await ExecuteAsync(await TechnologyEndpoints.GetByKeyAsync("cobol", database.Repository, CancellationToken.None));

        Assert.Equal(StatusCodes.Status200OK, all.StatusCode);
        using var list = JsonDocument.Parse(all.Body);
        Assert.Equal(SeedTechnologies.All.Count, list.RootElement.GetArrayLength());
        using var one = JsonDocument.Parse(dapper.Body);
        Assert.Equal("csharp-dotnet", one.RootElement.GetProperty("implies")[0].GetProperty("technologyKey").GetString());
        Assert.Equal("data", one.RootElement.GetProperty("fills")[0].GetProperty("partId").GetString());
        Assert.Equal(StatusCodes.Status404NotFound, missing.StatusCode);
    }

    [Fact]
    public async Task ReseedingKeepsAnAuthorsEditedTechnology()
    {
        await using var database = await TestDatabase.CreateAsync();
        var sqlite = (await database.Repository.GetTechnologyAsync("sqlite"))!;
        await using (var connection = new SqliteConnection(database.ConnectionString))
        {
            await connection.OpenAsync();
            await connection.ExecuteAsync("UPDATE Technologies SET DocumentJson = @Document WHERE Key = 'sqlite'",
                new { Document = JsonSerializer.Serialize(sqlite with { Label = "SQLite 3" }, new JsonSerializerOptions(JsonSerializerDefaults.Web)) });
        }

        await database.Repository.InitializeAsync();

        Assert.Equal("SQLite 3", (await database.Repository.GetTechnologyAsync("sqlite"))!.Label);
    }

    [Fact]
    public void ValidationReportsBrokenRelations()
    {
        var graph = new List<Technology>
        {
            new(1, "a", "", "web", [new("web-api", "kitchen"), new("mobile", "screen")],
                [new("a", "Self"), new("ghost", "")], []),
            new(1, "a", "Again", "web", [], [], [])
        };

        var errors = TechnologyRules.Validate(graph, PartIds);

        Assert.Contains(errors, error => error.Contains("appears more than once"));
        Assert.Contains(errors, error => error.Contains("needs a label"));
        Assert.Contains(errors, error => error.Contains("unknown part 'kitchen'"));
        Assert.Contains(errors, error => error.Contains("unknown project type 'mobile'"));
        Assert.Contains(errors, error => error.Contains("implies itself"));
        Assert.Contains(errors, error => error.Contains("unknown technology 'ghost'"));
        Assert.Contains(errors, error => error.Contains("without a reason"));
    }

    private static async Task<(int StatusCode, string Body)> ExecuteAsync(IResult result)
    {
        var context = new DefaultHttpContext { RequestServices = new ServiceCollection().AddLogging().AddOptions().BuildServiceProvider() };
        await using var body = new MemoryStream();
        context.Response.Body = body;
        await result.ExecuteAsync(context);
        return (context.Response.StatusCode, System.Text.Encoding.UTF8.GetString(body.ToArray()));
    }

    private sealed class TestDatabase : IAsyncDisposable
    {
        private readonly string directory;
        public string ConnectionString { get; }
        public WikiContentRepository Repository { get; }

        private TestDatabase(string directory)
        {
            this.directory = directory;
            ConnectionString = $"Data Source={Path.Combine(directory, "technologies.db")};Pooling=False";
            Repository = new WikiContentRepository(ConnectionString);
        }

        public static async Task<TestDatabase> CreateAsync()
        {
            var directory = Path.Combine(Path.GetTempPath(), $"dev-wiki-technology-tests-{Guid.NewGuid():N}");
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
