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

        Assert.Equal(8, concepts.Count);
        Assert.Equal(new[] { "entry-point", "endpoints", "data-models", "dtos", "data-access", "testing", "http-request", "application-logic" },
            concepts.OrderBy(item => item.Order).Select(item => item.Id));
        Assert.NotNull(entryPoint);
        Assert.Equal(1, entryPoint.SchemaVersion);
        Assert.Equal(new[] { "csharp-dotnet", "swift" }, entryPoint.Examples.SelectMany(item => item.StackKeys));
        Assert.Equal(entryPoint.Examples[0].Scenario, entryPoint.Examples[1].Scenario);
        Assert.Contains(entryPoint.GuideAvailability!, guide => guide.StackKey == "csharp-dotnet" && guide.Status == "available" && guide.TopicSlug == "program-entry-point");
        Assert.Contains(entryPoint.GuideAvailability!, guide => guide.StackKey == "swift" && guide.Status == "available" && guide.TopicSlug == "swift-api-entry-point");
        Assert.Contains(entryPoint.GuideAvailability!, guide => guide.StackKey == "react-typescript" && guide.Status == "planned");
        Assert.Contains(concepts.Single(item => item.Id == "entry-point").GuideAvailability!, guide => guide.StackKey == "react-typescript" && guide.Status == "planned");
        Assert.NotNull(await repository.GetTopicAsync("program-entry-point"));
        Assert.NotNull(await repository.GetTopicAsync("swift-api-entry-point"));
        Assert.Contains("?", (await repository.GetTopicAsync("swift-api-entry-point"))!.Exercise.Reflection);
        Assert.Contains("?", (await repository.GetTopicAsync("program-entry-point"))!.Exercise.Reflection);
        Assert.Contains("?", (await repository.GetTopicAsync("project-startup-shortcuts"))!.Exercise.Reflection);
        Assert.Null(await repository.GetConceptAsync("missing-concept"));
    }

    [Fact]
    public async Task LegacyConceptDocumentsExposeSeededGuideAvailabilityWithoutChangingCustomizedContent()
    {
        await using var database = await TestDatabase.CreateAsync();
        var options = new JsonSerializerOptions(JsonSerializerDefaults.Web);
        var entryPoint = (await database.Repository.GetConceptAsync("entry-point"))!;
        var legacyDocument = JsonSerializer.Serialize(entryPoint with { Title = "My customized entry point", GuideAvailability = null }, options);
        await using (var connection = new SqliteConnection(database.ConnectionString))
        {
            await connection.OpenAsync();
            await connection.ExecuteAsync("UPDATE WikiConcepts SET DocumentJson = @Document WHERE Id = 'entry-point'", new { Document = legacyDocument });
        }

        await database.Repository.InitializeAsync();
        var upgraded = await database.Repository.GetConceptAsync("entry-point");
        var summary = (await database.Repository.GetConceptsAsync()).Single(item => item.Id == "entry-point");
        Assert.Equal("My customized entry point", upgraded?.Title);
        Assert.Contains(upgraded!.GuideAvailability!, guide => guide.StackKey == "csharp-dotnet" && guide.TopicSlug == "program-entry-point");
        Assert.Contains(summary.GuideAvailability!, guide => guide.StackKey == "react-typescript" && guide.Status == "planned");
    }

    [Fact]
    public async Task InitializationAddsStartupLessonToNewAndExistingDatabases()
    {
        await using var database = await TestDatabase.CreateAsync();
        var startup = await database.Repository.GetTopicAsync("project-startup-shortcuts");
        Assert.NotNull(startup);
        Assert.Equal("shell", startup.StackKey);
        Assert.Equal(3, startup.QuizQuestions?.Count);
        Assert.NotEmpty(startup.Exercise.AnswerKeyItems!);
        Assert.Contains(await database.Repository.GetTopicsAsync("shell"), item => item.Slug == startup.Slug);

        await using (var connection = new SqliteConnection(database.ConnectionString))
        {
            await connection.OpenAsync();
            await connection.ExecuteAsync("DELETE FROM WikiTopics WHERE Slug = @Slug", new { startup.Slug });
        }
        await database.Repository.InitializeAsync();
        Assert.NotNull(await database.Repository.GetTopicAsync("project-startup-shortcuts"));
    }

    [Fact]
    public async Task LegacyDatabaseUpgradePreservesCustomizedTitleAndReinitializationKeepsIt()
    {
        var directory = Path.Combine(Path.GetTempPath(), $"dev-wiki-legacy-{Guid.NewGuid():N}");
        Directory.CreateDirectory(directory);
        try
        {
            var connectionString = $"Data Source={Path.Combine(directory, "legacy.db")}";
            await using (var connection = new SqliteConnection(connectionString))
            {
                await connection.OpenAsync();
                await connection.ExecuteAsync("""
                    CREATE TABLE WikiTopics (Slug TEXT PRIMARY KEY, StackKey TEXT NOT NULL, Title TEXT NOT NULL, Summary TEXT NOT NULL,
                        ReadTimeMinutes INTEGER NOT NULL, SectionsJson TEXT NOT NULL, QuizJson TEXT NOT NULL, ExerciseJson TEXT NOT NULL);
                    INSERT INTO WikiTopics VALUES ('project-startup-shortcuts', 'csharp-dotnet', 'My customized title', 'Old summary', 8, '[]', '{}', '{}');
                    """);
            }

            var repository = new WikiContentRepository(connectionString);
            await repository.InitializeAsync();
            var upgraded = await repository.GetTopicAsync("project-startup-shortcuts");
            Assert.Equal("My customized title", upgraded?.Title);
            Assert.Equal("shell", upgraded?.StackKey);
            Assert.Equal(3, upgraded?.QuizQuestions?.Count);
            Assert.Contains("What happens to your project's processes", upgraded?.Exercise.Reflection);

            await repository.InitializeAsync();
            Assert.Equal("My customized title", (await repository.GetTopicAsync("project-startup-shortcuts"))?.Title);
        }
        finally
        {
            if (Directory.Exists(directory)) Directory.Delete(directory, recursive: true);
        }
    }

    [Fact]
    public async Task ExistingSwiftTopicUpgradeRefreshesReflectionAndPreservesCustomizedTitle()
    {
        await using var database = await TestDatabase.CreateAsync();
        var existing = (await database.Repository.GetTopicAsync("swift-api-entry-point"))!;
        const string customizedTitle = "My customized Swift guide";
        var oldReflection = existing.Exercise with
        {
            Reflection = "You connected a small HTTP route at startup and kept the response behavior easy to verify."
        };

        await using (var connection = new SqliteConnection(database.ConnectionString))
        {
            await connection.OpenAsync();
            await connection.ExecuteAsync(
                "UPDATE WikiTopics SET Title = @Title, ExerciseJson = @ExerciseJson WHERE Slug = @Slug",
                new
                {
                    Slug = existing.Slug,
                    Title = customizedTitle,
                    ExerciseJson = JsonSerializer.Serialize(oldReflection, new JsonSerializerOptions(JsonSerializerDefaults.Web))
                });
        }

        await database.Repository.InitializeAsync();

        var upgraded = await database.Repository.GetTopicAsync("swift-api-entry-point");
        Assert.Equal(customizedTitle, upgraded?.Title);
        Assert.Equal("How can you verify the health route is registered before the server starts accepting requests?", upgraded?.Exercise.Reflection);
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
        Assert.NotEmpty(startup.Exercise.AnswerKeyItems!);

        // An existing database created before the lesson existed still has topics,
        // so the first-run seed is skipped; the lesson must be added anyway.
        await using (var connection = new SqliteConnection(database.ConnectionString))
        {
            await connection.OpenAsync();
            await connection.ExecuteAsync("DELETE FROM WikiTopics WHERE Slug = 'project-startup-shortcuts'");
        }
        await database.Repository.InitializeAsync();

        Assert.NotNull(await database.Repository.GetTopicAsync("project-startup-shortcuts"));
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
