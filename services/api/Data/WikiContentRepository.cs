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
            """, cancellationToken: cancellationToken));

        var existing = await connection.ExecuteScalarAsync<long>(
            new CommandDefinition("SELECT COUNT(*) FROM WikiTopics", cancellationToken: cancellationToken));
        if (existing == 0)
        {
            await InsertTopicAsync(connection, SeedTopics.ProgramEntryPoint, cancellationToken);
        }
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

    private sealed record TopicSummaryRow(string Slug, string StackKey, string Title, string Summary, long ReadTimeMinutes);
    private sealed record TopicRow(string Slug, string StackKey, string Title, string Summary, long ReadTimeMinutes, string SectionsJson, string QuizJson, string ExerciseJson);
}
