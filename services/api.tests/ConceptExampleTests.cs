using System.Text.Json;
using Dapper;
using DevWiki.Api.Content;
using DevWiki.Api.Data;
using Microsoft.Data.Sqlite;
using Xunit;

namespace DevWiki.Api.Tests;

public sealed class ConceptExampleTests
{
    // Peek puts two examples side by side, so a long line or sample would wrap or scroll.
    private const int LongestLine = 72;
    private const int MostLines = 26;

    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);

    [Fact]
    public async Task EveryConceptHasExamplesForTheMainStacksInOneScenario()
    {
        await using var database = await TestDatabase.CreateAsync();
        var knownStacks = StackCatalog.All.Select(stack => stack.Key).ToHashSet();

        foreach (var summary in await database.Repository.GetConceptsAsync())
        {
            var examples = (await database.Repository.GetConceptAsync(summary.Id))!.Examples;
            var stackKeys = examples.SelectMany(example => example.StackKeys).ToArray();

            Assert.True(summary.HasExamples, $"{summary.Id} has no examples");
            Assert.Contains("csharp-dotnet", stackKeys);
            Assert.Contains("swift", stackKeys);
            if (summary.Id != "entry-point") Assert.Contains("react-typescript", stackKeys);
            Assert.Subset(knownStacks, stackKeys.ToHashSet());
            Assert.Equal(stackKeys.Distinct(), stackKeys);
            Assert.Single(examples.Select(example => example.Scenario).Distinct());
        }
    }

    [Fact]
    public void ExamplesHaveUniqueIdsAndFitBesideEachOther()
    {
        var examples = SeedConcepts.All.SelectMany(concept => concept.Examples).ToArray();

        Assert.Equal(examples.Length, examples.Select(example => example.Id).Distinct().Count());
        foreach (var example in SeedConceptExamples.ById.Values.SelectMany(items => items))
        {
            var lines = example.Code.Split('\n');
            Assert.False(string.IsNullOrWhiteSpace(example.Caption), $"{example.Id} has no caption");
            Assert.True(lines.Length <= MostLines, $"{example.Id} has {lines.Length} lines");
            Assert.True(lines.Max(line => line.Length) <= LongestLine, $"{example.Id} has a line of {lines.Max(line => line.Length)} characters");
        }
    }

    [Fact]
    public async Task StoredConceptsWithoutExamplesGetTheSeededOnesAndOthersKeepTheirOwn()
    {
        await using var database = await TestDatabase.CreateAsync();
        var own = new ConceptExample("mine", ["swift"], "swift", "My scenario", "My caption", "print(1)");
        await database.ReplaceAsync("endpoints", concept => concept with { Examples = [] });
        await database.ReplaceAsync("testing", concept => concept with { Examples = [own] });

        await database.Repository.InitializeAsync();
        var summaries = await database.Repository.GetConceptsAsync();
        var endpoints = (await database.Repository.GetConceptAsync("endpoints"))!;
        var testing = (await database.Repository.GetConceptAsync("testing"))!;

        Assert.Equal(SeedConceptExamples.ById["endpoints"].Select(example => example.Id), endpoints.Examples.Select(example => example.Id));
        Assert.True(summaries.Single(item => item.Id == "endpoints").HasExamples);
        Assert.Equal("mine", Assert.Single(testing.Examples).Id);
    }

    private sealed class TestDatabase : IAsyncDisposable
    {
        private readonly string directory;
        private readonly string connectionString;
        public WikiContentRepository Repository { get; }

        private TestDatabase(string directory)
        {
            this.directory = directory;
            connectionString = $"Data Source={Path.Combine(directory, "examples.db")};Pooling=False";
            Repository = new WikiContentRepository(connectionString);
        }

        public static async Task<TestDatabase> CreateAsync()
        {
            var directory = Path.Combine(Path.GetTempPath(), $"dev-wiki-example-tests-{Guid.NewGuid():N}");
            Directory.CreateDirectory(directory);
            var database = new TestDatabase(directory);
            await database.Repository.InitializeAsync();
            return database;
        }

        /// <summary>Rewrites one stored concept, as an older database or an author would have it.</summary>
        public async Task ReplaceAsync(string id, Func<WikiConcept, WikiConcept> change)
        {
            await using var connection = new SqliteConnection(connectionString);
            var document = await connection.QuerySingleAsync<string>("SELECT DocumentJson FROM WikiConcepts WHERE Id = @id", new { id });
            var changed = change(JsonSerializer.Deserialize<WikiConcept>(document, JsonOptions)!);
            await connection.ExecuteAsync("UPDATE WikiConcepts SET DocumentJson = @document WHERE Id = @id",
                new { id, document = JsonSerializer.Serialize(changed, JsonOptions) });
        }

        public ValueTask DisposeAsync()
        {
            if (Directory.Exists(directory)) Directory.Delete(directory, recursive: true);
            return ValueTask.CompletedTask;
        }
    }
}
