using System.Text.Json;
using Dapper;
using DevWiki.Api.Content;
using DevWiki.Api.Data;
using Microsoft.Data.Sqlite;
using Xunit;

namespace DevWiki.Api.Tests;

public sealed class ConceptExplanationTests
{
    [Fact]
    public async Task EverySeededConceptHasAPlainExplanationScenarioAndDeeperLayer()
    {
        await using var database = await TestDatabase.CreateAsync();
        var stackKeys = StackCatalog.All.Select(stack => stack.Key).ToHashSet();
        var summaries = await database.Repository.GetConceptsAsync();
        var conceptIds = summaries.Select(summary => summary.Id).ToHashSet();

        foreach (var summary in summaries)
        {
            var concept = (await database.Repository.GetConceptAsync(summary.Id))!;
            Assert.Equal(1, concept.SchemaVersion);
            Assert.False(string.IsNullOrWhiteSpace(concept.PlainExplanation), $"{concept.Id} has no plain explanation");
            Assert.False(string.IsNullOrWhiteSpace(concept.Scenario), $"{concept.Id} has no scenario");
            Assert.NotNull(concept.GoDeeper);
            Assert.NotEmpty(concept.GoDeeper.TradeOffs);
            Assert.True(concept.GoDeeper.StackDifferences.Count >= 2, $"{concept.Id} compares fewer than two stacks");
            Assert.All(concept.GoDeeper.StackDifferences, difference => Assert.Contains(difference.StackKey, stackKeys));
            Assert.NotEmpty(concept.RelatedConcepts);
            Assert.All(concept.RelatedConcepts, related => Assert.Contains(related, conceptIds));
        }
    }

    [Fact]
    public async Task StoredConceptsWithoutExplanationsAreFilledWithoutOverwritingAuthorText()
    {
        await using var database = await TestDatabase.CreateAsync();
        var options = new JsonSerializerOptions(JsonSerializerDefaults.Web);
        var entryPoint = (await database.Repository.GetConceptAsync("entry-point"))!;
        var endpoints = (await database.Repository.GetConceptAsync("endpoints"))!;
        await using (var connection = new SqliteConnection(database.ConnectionString))
        {
            await connection.OpenAsync();
            await connection.ExecuteAsync("UPDATE WikiConcepts SET DocumentJson = @Document WHERE Id = 'entry-point'",
                new { Document = JsonSerializer.Serialize(entryPoint with { PlainExplanation = null, Scenario = null, GoDeeper = null }, options) });
            await connection.ExecuteAsync("UPDATE WikiConcepts SET DocumentJson = @Document WHERE Id = 'endpoints'",
                new { Document = JsonSerializer.Serialize(endpoints with { PlainExplanation = "My own words." }, options) });
        }

        await database.Repository.InitializeAsync();
        var legacy = (await database.Repository.GetConceptAsync("entry-point"))!;
        var customized = (await database.Repository.GetConceptAsync("endpoints"))!;

        Assert.Equal(SeedConcepts.All.Single(item => item.Id == "entry-point").PlainExplanation, legacy.PlainExplanation);
        Assert.NotNull(legacy.GoDeeper);
        Assert.Equal("My own words.", customized.PlainExplanation);
    }

    [Fact]
    public void LegacyJsonWithoutExplanationFieldsStillDeserializes()
    {
        const string legacyJson = """
            {"schemaVersion":1,"id":"entry-point","title":"Entry point","summary":"s","category":"c","order":1,"readTimeMinutes":5,
             "sections":[],"examples":[],"relatedConcepts":[]}
            """;

        var concept = JsonSerializer.Deserialize<WikiConcept>(legacyJson, new JsonSerializerOptions(JsonSerializerDefaults.Web))!;

        Assert.Null(concept.PlainExplanation);
        Assert.Equal("Entry point", concept.Title);
    }

    private sealed class TestDatabase : IAsyncDisposable
    {
        private readonly string directory;
        public string ConnectionString { get; }
        public WikiContentRepository Repository { get; }

        private TestDatabase(string directory)
        {
            this.directory = directory;
            ConnectionString = $"Data Source={Path.Combine(directory, "explanations.db")};Pooling=False";
            Repository = new WikiContentRepository(ConnectionString);
        }

        public static async Task<TestDatabase> CreateAsync()
        {
            var directory = Path.Combine(Path.GetTempPath(), $"dev-wiki-explanation-tests-{Guid.NewGuid():N}");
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
