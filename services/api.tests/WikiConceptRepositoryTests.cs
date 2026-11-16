using System.Text.Json;
using Dapper;
using DevWiki.Api.Content;
using DevWiki.Api.Data;
using Microsoft.Data.Sqlite;
using Xunit;

namespace DevWiki.Api.Tests;

public sealed class WikiConceptRepositoryTests
{
    [Fact]
    public async Task InitializationSeedsStackNeutralConceptsAndKeepsLegacyTopics()
    {
        await using var database = await TestDatabase.CreateAsync();
        var repository = database.Repository;

        var concepts = await repository.GetConceptsAsync();
        var entryPoint = await repository.GetConceptAsync("entry-point");

        Assert.Equal(6, concepts.Count);
        Assert.Equal(new[] { "entry-point", "endpoints", "data-models", "dtos", "data-access", "testing" },
            concepts.OrderBy(item => item.Order).Select(item => item.Id));
        Assert.NotNull(entryPoint);
        Assert.Equal(1, entryPoint.SchemaVersion);
        Assert.Equal(new[] { "csharp-dotnet", "swift" }, entryPoint.Examples.SelectMany(item => item.StackKeys));
        Assert.Equal(entryPoint.Examples[0].Scenario, entryPoint.Examples[1].Scenario);
        Assert.NotNull(await repository.GetTopicAsync("program-entry-point"));
        Assert.NotNull(await repository.GetTopicAsync("swift-api-entry-point"));
        Assert.Null(await repository.GetConceptAsync("missing-concept"));
    }

    [Fact]
    public async Task InitializationAddsTheStartupLessonToNewAndExistingDatabases()
    {
        await using var database = await TestDatabase.CreateAsync();

        var startup = await database.Repository.GetTopicAsync("project-startup-shortcuts");
        Assert.NotNull(startup);
        Assert.NotEmpty(startup.Sections);
        Assert.NotEmpty(startup.Quiz.Options);
        Assert.Contains(startup.Quiz.Options, option => option.Id == startup.Quiz.CorrectOptionId);
        Assert.Equal("shell", startup.StackKey);
        Assert.Equal(3, startup.QuizQuestions?.Count);
        Assert.NotNull(startup.Context);
        Assert.NotNull(startup.Exercise.AnswerKey);

        // An existing database created before the lesson existed still has topics,
        // so the first-run seed is skipped; the lesson must be added anyway.
        await using (var connection = new SqliteConnection(database.ConnectionString))
        {
            await connection.OpenAsync();
            await connection.ExecuteAsync("DELETE FROM WikiTopics WHERE Slug = 'project-startup-shortcuts'");
        }
        await database.Repository.InitializeAsync();

        Assert.NotNull(await database.Repository.GetTopicAsync("project-startup-shortcuts"));
        Assert.NotNull(await database.Repository.GetTopicAsync("program-entry-point"));
    }

    [Fact]
    public async Task ReinitializationDoesNotOverwriteACustomizedStartupLesson()
    {
        await using var database = await TestDatabase.CreateAsync();
        await using (var connection = new SqliteConnection(database.ConnectionString))
        {
            await connection.OpenAsync();
            await connection.ExecuteAsync(
                "UPDATE WikiTopics SET Title = 'Locally curated startup' WHERE Slug = 'project-startup-shortcuts'");
        }

        await database.Repository.InitializeAsync();

        var upgraded = await database.Repository.GetTopicAsync("project-startup-shortcuts");
        Assert.Equal("Locally curated startup", upgraded?.Title);
        Assert.Equal("shell", upgraded?.StackKey);
        Assert.Equal(3, upgraded?.QuizQuestions?.Count);
    }

    [Fact]
    public async Task ReinitializationDoesNotOverwriteAnExistingConceptDocument()
    {
        await using var database = await TestDatabase.CreateAsync();
        await database.Repository.InitializeAsync();

        await using (var connection = new SqliteConnection(database.ConnectionString))
        {
            await connection.OpenAsync();
            var document = await connection.QuerySingleAsync<string>(
                "SELECT DocumentJson FROM WikiConcepts WHERE Id = @Id", new { Id = "entry-point" });
            var customized = JsonSerializer.Deserialize<WikiConcept>(document, new JsonSerializerOptions(JsonSerializerDefaults.Web))!
                with { Title = "Locally curated entry point" };
            await connection.ExecuteAsync("UPDATE WikiConcepts SET DocumentJson = @Document WHERE Id = @Id", new
            {
                Id = customized.Id,
                Document = JsonSerializer.Serialize(customized, new JsonSerializerOptions(JsonSerializerDefaults.Web))
            });
        }

        await database.Repository.InitializeAsync();

        var saved = await database.Repository.GetConceptAsync("entry-point");
        Assert.Equal("Locally curated entry point", saved?.Title);
    }

    [Fact]
    public async Task UnsupportedSchemaVersionsAndMalformedDocumentsAreRejected()
    {
        await using var database = await TestDatabase.CreateAsync();
        await database.Repository.InitializeAsync();

        await using (var connection = new SqliteConnection(database.ConnectionString))
        {
            await connection.OpenAsync();
            await connection.ExecuteAsync("UPDATE WikiConcepts SET SchemaVersion = 99 WHERE Id = 'entry-point'");
        }
        await Assert.ThrowsAsync<UnsupportedContentVersionException>(() => database.Repository.GetConceptAsync("entry-point"));

        await using (var connection = new SqliteConnection(database.ConnectionString))
        {
            await connection.OpenAsync();
            await connection.ExecuteAsync("UPDATE WikiConcepts SET SchemaVersion = 1, DocumentJson = '{' WHERE Id = 'entry-point'");
        }
        await Assert.ThrowsAsync<JsonException>(() => database.Repository.GetConceptAsync("entry-point"));
    }

    private sealed class TestDatabase : IAsyncDisposable
    {
        private readonly string directory;
        public string ConnectionString { get; }
        public WikiContentRepository Repository { get; }

        private TestDatabase(string directory)
        {
            this.directory = directory;
            ConnectionString = $"Data Source={Path.Combine(directory, "concepts.db")}";
            Repository = new WikiContentRepository(ConnectionString);
        }

        public static async Task<TestDatabase> CreateAsync()
        {
            var directory = Path.Combine(Path.GetTempPath(), $"dev-wiki-tests-{Guid.NewGuid():N}");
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
