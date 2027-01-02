using System.Text.Json;
using Dapper;
using DevWiki.Api.Content;
using Microsoft.Data.Sqlite;

namespace DevWiki.Api.Data;

public sealed class WikiContentRepository(string connectionString) : IWikiContentRepository
{
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web) { AllowOutOfOrderMetadataProperties = true };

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
                ExerciseJson TEXT NOT NULL,
                QuizQuestionsJson TEXT NULL,
                ContextJson TEXT NULL
            );
            CREATE TABLE IF NOT EXISTS WikiConcepts (
                Id TEXT NOT NULL PRIMARY KEY,
                SchemaVersion INTEGER NOT NULL,
                DocumentJson TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS ConceptDecks (
                ConceptId TEXT NOT NULL PRIMARY KEY,
                SchemaVersion INTEGER NOT NULL,
                DocumentJson TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS ConceptChecks (
                ConceptId TEXT NOT NULL PRIMARY KEY,
                SchemaVersion INTEGER NOT NULL,
                DocumentJson TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS ProjectMapLayers (
                ProjectType TEXT NOT NULL PRIMARY KEY,
                SchemaVersion INTEGER NOT NULL,
                DocumentJson TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS Technologies (
                Key TEXT NOT NULL PRIMARY KEY,
                SchemaVersion INTEGER NOT NULL,
                DocumentJson TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS ProjectMaps (
                ProjectType TEXT NOT NULL PRIMARY KEY,
                SchemaVersion INTEGER NOT NULL,
                DocumentJson TEXT NOT NULL
            );
            """, cancellationToken: cancellationToken));

        var topicColumns = (await connection.QueryAsync<string>("SELECT name FROM pragma_table_info('WikiTopics')")).ToHashSet(StringComparer.OrdinalIgnoreCase);
        if (!topicColumns.Contains("QuizQuestionsJson")) await connection.ExecuteAsync(new CommandDefinition("ALTER TABLE WikiTopics ADD COLUMN QuizQuestionsJson TEXT NULL", cancellationToken: cancellationToken));
        if (!topicColumns.Contains("ContextJson")) await connection.ExecuteAsync(new CommandDefinition("ALTER TABLE WikiTopics ADD COLUMN ContextJson TEXT NULL", cancellationToken: cancellationToken));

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

        foreach (var deck in SeedConceptDecks.All)
        {
            await connection.ExecuteAsync(new CommandDefinition("""
                INSERT OR IGNORE INTO ConceptDecks (ConceptId, SchemaVersion, DocumentJson)
                VALUES (@ConceptId, @SchemaVersion, @DocumentJson)
                """, new
            {
                deck.ConceptId,
                deck.SchemaVersion,
                DocumentJson = JsonSerializer.Serialize(deck, JsonOptions)
            }, cancellationToken: cancellationToken));
        }

        foreach (var checkSet in SeedConceptChecks.All)
        {
            await connection.ExecuteAsync(new CommandDefinition("""
                INSERT OR IGNORE INTO ConceptChecks (ConceptId, SchemaVersion, DocumentJson)
                VALUES (@ConceptId, @SchemaVersion, @DocumentJson)
                """, new
            {
                checkSet.ConceptId,
                checkSet.SchemaVersion,
                DocumentJson = JsonSerializer.Serialize(checkSet, JsonOptions)
            }, cancellationToken: cancellationToken));
        }

        foreach (var map in SeedProjectMaps.All)
        {
            await connection.ExecuteAsync(new CommandDefinition("""
                INSERT OR IGNORE INTO ProjectMaps (ProjectType, SchemaVersion, DocumentJson)
                VALUES (@ProjectType, @SchemaVersion, @DocumentJson)
                """, new
            {
                map.ProjectType,
                map.SchemaVersion,
                DocumentJson = JsonSerializer.Serialize(map, JsonOptions)
            }, cancellationToken: cancellationToken));
        }

        foreach (var technology in SeedTechnologies.All)
        {
            await connection.ExecuteAsync(new CommandDefinition("""
                INSERT OR IGNORE INTO Technologies (Key, SchemaVersion, DocumentJson)
                VALUES (@Key, @SchemaVersion, @DocumentJson)
                """, new
            {
                technology.Key,
                technology.SchemaVersion,
                DocumentJson = JsonSerializer.Serialize(technology, JsonOptions)
            }, cancellationToken: cancellationToken));
        }

        foreach (var layerSet in SeedProjectMapLayers.All)
        {
            await connection.ExecuteAsync(new CommandDefinition("""
                INSERT OR IGNORE INTO ProjectMapLayers (ProjectType, SchemaVersion, DocumentJson)
                VALUES (@ProjectType, @SchemaVersion, @DocumentJson)
                """, new
            {
                layerSet.ProjectType,
                layerSet.SchemaVersion,
                DocumentJson = JsonSerializer.Serialize(layerSet, JsonOptions)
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
            await InsertTopicIfMissingAsync(connection, SeedTopics.ProgramEntryPoint, cancellationToken);
            await UpdateTopicContentIfNotCustomizedAsync(connection, SeedTopics.ProgramEntryPoint, cancellationToken);
            await UpdateTopicContentIfNotCustomizedAsync(connection, SeedTopics.SwiftApiEntryPoint, cancellationToken);
        }

        await InsertTopicIfMissingAsync(connection, ProjectStartupTopic.Content, cancellationToken);
        await connection.ExecuteAsync(new CommandDefinition("""
            UPDATE WikiTopics SET StackKey = @StackKey, Summary = @Summary, ReadTimeMinutes = @ReadTimeMinutes,
                SectionsJson = @SectionsJson, QuizJson = @QuizJson, ExerciseJson = @ExerciseJson,
                QuizQuestionsJson = @QuizQuestionsJson, ContextJson = @ContextJson
            WHERE Slug = @Slug AND (StackKey = 'csharp-dotnet' OR Title = @Title)
            """, TopicParameters(ProjectStartupTopic.Content), cancellationToken: cancellationToken));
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
            "SELECT Slug, StackKey, Title, Summary, ReadTimeMinutes, SectionsJson, QuizJson, ExerciseJson, QuizQuestionsJson, ContextJson FROM WikiTopics WHERE Slug = @Slug",
            new { Slug = slug }, cancellationToken: cancellationToken));
        return row is null ? null : new WikiTopic(
            row.Slug,
            row.StackKey,
            row.Title,
            row.Summary,
            checked((int)row.ReadTimeMinutes),
            JsonSerializer.Deserialize<IReadOnlyList<LessonSection>>(row.SectionsJson, JsonOptions) ?? [],
            JsonSerializer.Deserialize<QuizQuestion>(row.QuizJson, JsonOptions)!,
            JsonSerializer.Deserialize<PracticeExercise>(row.ExerciseJson, JsonOptions)!,
            JsonSerializer.Deserialize<IReadOnlyList<QuizQuestion>>(row.QuizQuestionsJson ?? "null", JsonOptions),
            JsonSerializer.Deserialize<LessonContext>(row.ContextJson ?? "null", JsonOptions));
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
                concept.Examples.Count > 0, concept.GuideAvailability ?? [])).ToArray();
    }

    public async Task<WikiConcept?> GetConceptAsync(string id, CancellationToken cancellationToken = default)
    {
        await using var connection = new SqliteConnection(connectionString);
        var row = await connection.QuerySingleOrDefaultAsync<ConceptRow>(new CommandDefinition(
            "SELECT Id, SchemaVersion, DocumentJson FROM WikiConcepts WHERE Id = @Id",
            new { Id = id }, cancellationToken: cancellationToken));
        if (row is null) return null;

        var concept = ToConcept(row);
        var deckRow = await connection.QuerySingleOrDefaultAsync<ConceptDocumentRow>(new CommandDefinition(
            "SELECT ConceptId, SchemaVersion, DocumentJson FROM ConceptDecks WHERE ConceptId = @Id",
            new { Id = id }, cancellationToken: cancellationToken));
        var checksRow = await connection.QuerySingleOrDefaultAsync<ConceptDocumentRow>(new CommandDefinition(
            "SELECT ConceptId, SchemaVersion, DocumentJson FROM ConceptChecks WHERE ConceptId = @Id",
            new { Id = id }, cancellationToken: cancellationToken));
        return concept with
        {
            Deck = deckRow is null ? new ConceptDeck(SeedConceptDecks.CurrentSchemaVersion, id, []) : ToDeck(deckRow),
            Checks = checksRow is null ? [] : SeedConceptChecks.FillInParts(ToChecks(checksRow).Checks)
        };
    }

    public Task<bool> SaveConceptAsync(WikiConcept concept, CancellationToken cancellationToken = default) =>
        SaveDocumentAsync("UPDATE WikiConcepts SET SchemaVersion = @SchemaVersion, DocumentJson = @DocumentJson WHERE Id = @Id",
            concept.Id, concept.SchemaVersion, JsonSerializer.Serialize(concept, JsonOptions), cancellationToken);

    public Task<bool> SaveDeckAsync(ConceptDeck deck, CancellationToken cancellationToken = default) =>
        SaveDocumentAsync("""
            INSERT OR REPLACE INTO ConceptDecks (ConceptId, SchemaVersion, DocumentJson)
            SELECT Id, @SchemaVersion, @DocumentJson FROM WikiConcepts WHERE Id = @Id
            """, deck.ConceptId, deck.SchemaVersion, JsonSerializer.Serialize(deck, JsonOptions), cancellationToken);

    public Task<bool> SaveChecksAsync(ConceptCheckSet checks, CancellationToken cancellationToken = default) =>
        SaveDocumentAsync("""
            INSERT OR REPLACE INTO ConceptChecks (ConceptId, SchemaVersion, DocumentJson)
            SELECT Id, @SchemaVersion, @DocumentJson FROM WikiConcepts WHERE Id = @Id
            """, checks.ConceptId, checks.SchemaVersion, JsonSerializer.Serialize(checks, JsonOptions), cancellationToken);

    private async Task<bool> SaveDocumentAsync(string sql, string id, int schemaVersion, string documentJson, CancellationToken cancellationToken)
    {
        await using var connection = new SqliteConnection(connectionString);
        return await connection.ExecuteAsync(new CommandDefinition(sql,
            new { Id = id, SchemaVersion = schemaVersion, DocumentJson = documentJson }, cancellationToken: cancellationToken)) > 0;
    }

    private static ConceptCheckSet ToChecks(ConceptDocumentRow row)
    {
        if (row.SchemaVersion != SeedConceptChecks.CurrentSchemaVersion)
            throw new UnsupportedContentVersionException("Checks", row.ConceptId, checked((int)row.SchemaVersion));
        var checkSet = JsonSerializer.Deserialize<ConceptCheckSet>(row.DocumentJson, JsonOptions)
            ?? throw new JsonException($"Checks '{row.ConceptId}' contain an empty document.");
        if (checkSet.SchemaVersion != row.SchemaVersion || checkSet.ConceptId != row.ConceptId)
            throw new JsonException($"Checks '{row.ConceptId}' have inconsistent document metadata.");
        return checkSet;
    }

    private static ConceptDeck ToDeck(ConceptDocumentRow row)
    {
        if (row.SchemaVersion != SeedConceptDecks.CurrentSchemaVersion)
            throw new UnsupportedContentVersionException("Deck", row.ConceptId, checked((int)row.SchemaVersion));
        var deck = JsonSerializer.Deserialize<ConceptDeck>(row.DocumentJson, JsonOptions)
            ?? throw new JsonException($"Deck '{row.ConceptId}' contains an empty document.");
        if (deck.SchemaVersion != row.SchemaVersion || deck.ConceptId != row.ConceptId)
            throw new JsonException($"Deck '{row.ConceptId}' has inconsistent document metadata.");
        return deck with { Cards = deck.Cards.OrderBy(card => card.Number).ToArray() };
    }

    public async Task<IReadOnlyList<Technology>> GetTechnologiesAsync(CancellationToken cancellationToken = default)
    {
        await using var connection = new SqliteConnection(connectionString);
        var rows = await connection.QueryAsync<TechnologyRow>(new CommandDefinition(
            "SELECT Key, SchemaVersion, DocumentJson FROM Technologies", cancellationToken: cancellationToken));
        return rows.Select(ToTechnology).OrderBy(technology => technology.Label, StringComparer.OrdinalIgnoreCase).ToArray();
    }

    public async Task<Technology?> GetTechnologyAsync(string key, CancellationToken cancellationToken = default)
    {
        await using var connection = new SqliteConnection(connectionString);
        var row = await connection.QuerySingleOrDefaultAsync<TechnologyRow>(new CommandDefinition(
            "SELECT Key, SchemaVersion, DocumentJson FROM Technologies WHERE Key = @Key",
            new { Key = key }, cancellationToken: cancellationToken));
        return row is null ? null : ToTechnology(row);
    }

    private static Technology ToTechnology(TechnologyRow row)
    {
        if (row.SchemaVersion != SeedTechnologies.CurrentSchemaVersion)
            throw new UnsupportedContentVersionException("Technology", row.Key, checked((int)row.SchemaVersion));
        var technology = JsonSerializer.Deserialize<Technology>(row.DocumentJson, JsonOptions)
            ?? throw new JsonException($"Technology '{row.Key}' contains an empty document.");
        if (technology.SchemaVersion != row.SchemaVersion || technology.Key != row.Key)
            throw new JsonException($"Technology '{row.Key}' has inconsistent document metadata.");
        return technology;
    }

    public async Task<ProjectMap?> GetMapAsync(string projectType, CancellationToken cancellationToken = default)
    {
        await using var connection = new SqliteConnection(connectionString);
        var row = await connection.QuerySingleOrDefaultAsync<MapRow>(new CommandDefinition(
            "SELECT ProjectType, SchemaVersion, DocumentJson FROM ProjectMaps WHERE ProjectType = @ProjectType",
            new { ProjectType = projectType }, cancellationToken: cancellationToken));
        if (row is null) return null;
        if (row.SchemaVersion != SeedProjectMaps.CurrentSchemaVersion)
            throw new UnsupportedContentVersionException("Map", row.ProjectType, checked((int)row.SchemaVersion));

        var map = JsonSerializer.Deserialize<ProjectMap>(row.DocumentJson, JsonOptions)
            ?? throw new JsonException($"Map '{row.ProjectType}' contains an empty document.");
        if (map.SchemaVersion != row.SchemaVersion || map.ProjectType != row.ProjectType)
            throw new JsonException($"Map '{row.ProjectType}' has inconsistent document metadata.");
        var layersRow = await connection.QuerySingleOrDefaultAsync<MapRow>(new CommandDefinition(
            "SELECT ProjectType, SchemaVersion, DocumentJson FROM ProjectMapLayers WHERE ProjectType = @ProjectType",
            new { ProjectType = projectType }, cancellationToken: cancellationToken));
        return map with
        {
            Parts = map.Parts.OrderBy(part => part.Order).ToArray(),
            Layers = layersRow is null ? [] : ToLayers(layersRow).Layers.OrderBy(layer => layer.Order).ToArray()
        };
    }

    private static ProjectMapLayerSet ToLayers(MapRow row)
    {
        if (row.SchemaVersion != SeedProjectMapLayers.CurrentSchemaVersion)
            throw new UnsupportedContentVersionException("Layers", row.ProjectType, checked((int)row.SchemaVersion));
        var layerSet = JsonSerializer.Deserialize<ProjectMapLayerSet>(row.DocumentJson, JsonOptions)
            ?? throw new JsonException($"Layers '{row.ProjectType}' contain an empty document.");
        if (layerSet.SchemaVersion != row.SchemaVersion || layerSet.ProjectType != row.ProjectType)
            throw new JsonException($"Layers '{row.ProjectType}' have inconsistent document metadata.");
        return layerSet;
    }

    private static WikiConcept ToConcept(ConceptRow row)
    {
        if (row.SchemaVersion != 1)
            throw new UnsupportedContentVersionException(row.Id, checked((int)row.SchemaVersion));

        var concept = JsonSerializer.Deserialize<WikiConcept>(row.DocumentJson, JsonOptions)
            ?? throw new JsonException($"Concept '{row.Id}' contains an empty document.");
        if (concept.SchemaVersion != row.SchemaVersion || concept.Id != row.Id)
            throw new JsonException($"Concept '{row.Id}' has inconsistent document metadata.");
        if (concept.GuideAvailability is null)
        {
            var currentSeed = SeedConcepts.All.FirstOrDefault(item => item.Id == row.Id);
            concept = concept with { GuideAvailability = currentSeed?.GuideAvailability ?? [] };
        }
        return SeedConcepts.WithExamples(SeedConcepts.WithExplanation(concept));
    }

    private static Task<int> InsertTopicAsync(SqliteConnection connection, WikiTopic topic, CancellationToken cancellationToken) =>
        connection.ExecuteAsync(new CommandDefinition("""
            INSERT INTO WikiTopics (Slug, StackKey, Title, Summary, ReadTimeMinutes, SectionsJson, QuizJson, ExerciseJson, QuizQuestionsJson, ContextJson)
            VALUES (@Slug, @StackKey, @Title, @Summary, @ReadTimeMinutes, @SectionsJson, @QuizJson, @ExerciseJson, @QuizQuestionsJson, @ContextJson)
            """, TopicParameters(topic), cancellationToken: cancellationToken));

    private static Task<int> InsertTopicIfMissingAsync(SqliteConnection connection, WikiTopic topic, CancellationToken cancellationToken) =>
        connection.ExecuteAsync(new CommandDefinition("""
            INSERT OR IGNORE INTO WikiTopics (Slug, StackKey, Title, Summary, ReadTimeMinutes, SectionsJson, QuizJson, ExerciseJson, QuizQuestionsJson, ContextJson)
            VALUES (@Slug, @StackKey, @Title, @Summary, @ReadTimeMinutes, @SectionsJson, @QuizJson, @ExerciseJson, @QuizQuestionsJson, @ContextJson)
            """, TopicParameters(topic), cancellationToken: cancellationToken));

    private static Task<int> UpdateTopicContentIfNotCustomizedAsync(SqliteConnection connection, WikiTopic topic, CancellationToken cancellationToken) =>
        connection.ExecuteAsync(new CommandDefinition("""
            UPDATE WikiTopics SET StackKey = @StackKey, Summary = @Summary, ReadTimeMinutes = @ReadTimeMinutes,
                SectionsJson = @SectionsJson, QuizJson = @QuizJson, ExerciseJson = @ExerciseJson,
                QuizQuestionsJson = @QuizQuestionsJson, ContextJson = @ContextJson
            WHERE Slug = @Slug AND (StackKey = @StackKey OR Title = @Title)
            """, TopicParameters(topic), cancellationToken: cancellationToken));

    private static object TopicParameters(WikiTopic topic) => new
    {
        topic.Slug, topic.StackKey, topic.Title, topic.Summary, topic.ReadTimeMinutes,
        SectionsJson = JsonSerializer.Serialize(topic.Sections, JsonOptions),
        QuizJson = JsonSerializer.Serialize(topic.Quiz, JsonOptions),
        ExerciseJson = JsonSerializer.Serialize(topic.Exercise, JsonOptions),
        QuizQuestionsJson = topic.QuizQuestions is null ? null : JsonSerializer.Serialize(topic.QuizQuestions, JsonOptions),
        ContextJson = topic.Context is null ? null : JsonSerializer.Serialize(topic.Context, JsonOptions)
    };

    private sealed record TopicSummaryRow(string Slug, string StackKey, string Title, string Summary, long ReadTimeMinutes);
    private sealed record TopicRow(string Slug, string StackKey, string Title, string Summary, long ReadTimeMinutes, string SectionsJson, string QuizJson, string ExerciseJson, string? QuizQuestionsJson, string? ContextJson);
    private sealed record ConceptDocumentRow(string ConceptId, long SchemaVersion, string DocumentJson);
    private sealed record TechnologyRow(string Key, long SchemaVersion, string DocumentJson);
    private sealed record MapRow(string ProjectType, long SchemaVersion, string DocumentJson);
    private sealed record ConceptRow(string Id, long SchemaVersion, string DocumentJson);
}
