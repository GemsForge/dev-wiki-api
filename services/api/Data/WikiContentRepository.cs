using System.Text.Json;
using Dapper;
using DevWiki.Api.Content;
using Microsoft.Data.Sqlite;

namespace DevWiki.Api.Data;

public sealed class WikiContentRepository(string connectionString) : IWikiContentRepository
{
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);

    public async Task InitializeAsync(CancellationToken cancellationToken = default)
    {
        await using var connection = new SqliteConnection(connectionString);
        await connection.OpenAsync(cancellationToken);
        await connection.ExecuteAsync(new CommandDefinition("""
            CREATE TABLE IF NOT EXISTS WikiTopics (
                Slug TEXT NOT NULL PRIMARY KEY,
                StackKey TEXT NOT NULL,
                Title TEXT NOT NULL,
                Summary TEXT NOT NULL,
                ReadTimeMinutes INTEGER NOT NULL,
                SectionsJson TEXT NOT NULL,
                QuizJson TEXT NOT NULL,
                ExerciseJson TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS WikiConcepts (
                Id TEXT NOT NULL PRIMARY KEY,
                SchemaVersion INTEGER NOT NULL,
                DocumentJson TEXT NOT NULL
            );
            """, cancellationToken: cancellationToken));

        foreach (var concept in SeedConcepts.All)
        {
            await connection.ExecuteAsync(new CommandDefinition("""
                INSERT OR IGNORE INTO WikiConcepts (Id, SchemaVersion, DocumentJson)
                VALUES (@Id, @SchemaVersion, @DocumentJson)
                """, new
            {
                concept.Id,
                concept.SchemaVersion,
                DocumentJson = JsonSerializer.Serialize(concept, JsonOptions)
            }, cancellationToken: cancellationToken));
        }

        var existing = await connection.ExecuteScalarAsync<long>(
            new CommandDefinition("SELECT COUNT(*) FROM WikiTopics", cancellationToken: cancellationToken));
        if (existing == 0)
        {
            await InsertTopicAsync(connection, SeedTopics.ProgramEntryPoint, cancellationToken);
            await InsertTopicAsync(connection, SeedTopics.SwiftApiEntryPoint, cancellationToken);
        }
        else
        {
            await InsertTopicIfMissingAsync(connection, SeedTopics.SwiftApiEntryPoint, cancellationToken);
        }

        await InsertTopicIfMissingAsync(connection, ProjectStartupTopic.Content, cancellationToken);
    }

    public async Task<IReadOnlyList<TopicSummary>> GetTopicsAsync(string? stack, CancellationToken cancellationToken = default)
    {
        await using var connection = new SqliteConnection(connectionString);
        var rows = await connection.QueryAsync<TopicSummaryRow>(new CommandDefinition(
            "SELECT Slug, StackKey, Title, Summary, ReadTimeMinutes FROM WikiTopics WHERE (@Stack IS NULL OR StackKey = @Stack) ORDER BY Title",
            new { Stack = string.IsNullOrWhiteSpace(stack) ? null : stack },
            cancellationToken: cancellationToken));
        return rows.Select(row => new TopicSummary(row.Slug, row.StackKey, row.Title, row.Summary, checked((int)row.ReadTimeMinutes))).ToArray();
    }

    public async Task<WikiTopic?> GetTopicAsync(string slug, CancellationToken cancellationToken = default)
    {
        await using var connection = new SqliteConnection(connectionString);
        var row = await connection.QuerySingleOrDefaultAsync<TopicRow>(new CommandDefinition(
            "SELECT Slug, StackKey, Title, Summary, ReadTimeMinutes, SectionsJson, QuizJson, ExerciseJson FROM WikiTopics WHERE Slug = @Slug",
            new { Slug = slug }, cancellationToken: cancellationToken));
        return row is null ? null : new WikiTopic(
            row.Slug,
            row.StackKey,
            row.Title,
            row.Summary,
            checked((int)row.ReadTimeMinutes),
            JsonSerializer.Deserialize<IReadOnlyList<LessonSection>>(row.SectionsJson, JsonOptions) ?? [],
            JsonSerializer.Deserialize<QuizQuestion>(row.QuizJson, JsonOptions)!,
            JsonSerializer.Deserialize<PracticeExercise>(row.ExerciseJson, JsonOptions)!);
    }

    public async Task<IReadOnlyList<WikiConceptSummary>> GetConceptsAsync(CancellationToken cancellationToken = default)
    {
        await using var connection = new SqliteConnection(connectionString);
        var rows = await connection.QueryAsync<ConceptRow>(new CommandDefinition(
            "SELECT Id, SchemaVersion, DocumentJson FROM WikiConcepts ORDER BY Id",
            cancellationToken: cancellationToken));

        return rows.Select(row => ToConcept(row)).OrderBy(concept => concept.Order)
            .Select(concept => new WikiConceptSummary(concept.Id, concept.Title, concept.Summary,
                concept.Category, concept.Order, concept.Examples.SelectMany(example => example.StackKeys).Distinct().ToArray(),
                concept.Examples.Count > 0)).ToArray();
    }

    public async Task<WikiConcept?> GetConceptAsync(string id, CancellationToken cancellationToken = default)
    {
        await using var connection = new SqliteConnection(connectionString);
        var row = await connection.QuerySingleOrDefaultAsync<ConceptRow>(new CommandDefinition(
            "SELECT Id, SchemaVersion, DocumentJson FROM WikiConcepts WHERE Id = @Id",
            new { Id = id }, cancellationToken: cancellationToken));
        return row is null ? null : ToConcept(row);
    }

    private static WikiConcept ToConcept(ConceptRow row)
    {
        if (row.SchemaVersion != 1)
            throw new UnsupportedContentVersionException(row.Id, checked((int)row.SchemaVersion));

        var concept = JsonSerializer.Deserialize<WikiConcept>(row.DocumentJson, JsonOptions)
            ?? throw new JsonException($"Concept '{row.Id}' contains an empty document.");
        if (concept.SchemaVersion != row.SchemaVersion || concept.Id != row.Id)
            throw new JsonException($"Concept '{row.Id}' has inconsistent document metadata.");
        return concept;
    }

    private static Task<int> InsertTopicAsync(SqliteConnection connection, WikiTopic topic, CancellationToken cancellationToken) =>
        connection.ExecuteAsync(new CommandDefinition("""
            INSERT INTO WikiTopics (Slug, StackKey, Title, Summary, ReadTimeMinutes, SectionsJson, QuizJson, ExerciseJson)
            VALUES (@Slug, @StackKey, @Title, @Summary, @ReadTimeMinutes, @SectionsJson, @QuizJson, @ExerciseJson)
            """, new
        {
            topic.Slug,
            topic.StackKey,
            topic.Title,
            topic.Summary,
            topic.ReadTimeMinutes,
            SectionsJson = JsonSerializer.Serialize(topic.Sections, JsonOptions),
            QuizJson = JsonSerializer.Serialize(topic.Quiz, JsonOptions),
            ExerciseJson = JsonSerializer.Serialize(topic.Exercise, JsonOptions)
        }, cancellationToken: cancellationToken));

    private static Task<int> InsertTopicIfMissingAsync(SqliteConnection connection, WikiTopic topic, CancellationToken cancellationToken) =>
        connection.ExecuteAsync(new CommandDefinition("""
            INSERT OR IGNORE INTO WikiTopics (Slug, StackKey, Title, Summary, ReadTimeMinutes, SectionsJson, QuizJson, ExerciseJson)
            VALUES (@Slug, @StackKey, @Title, @Summary, @ReadTimeMinutes, @SectionsJson, @QuizJson, @ExerciseJson)
            """, new
        {
            topic.Slug,
            topic.StackKey,
            topic.Title,
            topic.Summary,
            topic.ReadTimeMinutes,
            SectionsJson = JsonSerializer.Serialize(topic.Sections, JsonOptions),
            QuizJson = JsonSerializer.Serialize(topic.Quiz, JsonOptions),
            ExerciseJson = JsonSerializer.Serialize(topic.Exercise, JsonOptions)
        }, cancellationToken: cancellationToken));

    private sealed record TopicSummaryRow(string Slug, string StackKey, string Title, string Summary, long ReadTimeMinutes);
    private sealed record TopicRow(string Slug, string StackKey, string Title, string Summary, long ReadTimeMinutes, string SectionsJson, string QuizJson, string ExerciseJson);
    private sealed record ConceptRow(string Id, long SchemaVersion, string DocumentJson);
}
