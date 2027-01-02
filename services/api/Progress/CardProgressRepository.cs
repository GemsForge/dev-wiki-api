using Dapper;
using Microsoft.Data.Sqlite;

namespace DevWiki.Api.Progress;

/// <summary>Stores each learner's card ratings (#52). Every call names the learner, so none can reach another's rows.</summary>
public interface ICardProgressRepository
{
    /// <summary>Adds the table when it is missing. Run it after the Identity migration, whose users it refers to.</summary>
    Task InitializeAsync(CancellationToken cancellationToken = default);
    Task<IReadOnlyList<CardProgress>> GetAsync(string learnerId, CancellationToken cancellationToken = default);

    /// <summary>Saves the ratings that are newer than the stored ones. Cards that are in no deck are left out.</summary>
    Task SaveAsync(string learnerId, IReadOnlyList<CardProgress> cards, CancellationToken cancellationToken = default);
}

public sealed class CardProgressRepository(string connectionString) : ICardProgressRepository
{
    /// <summary>Times are stored as Unix milliseconds, so that the newest one can be compared in SQL.</summary>
    private sealed record Row(string CardId, string Rating, long Step, long RatedAt, long DueAt);

    public async Task InitializeAsync(CancellationToken cancellationToken = default)
    {
        await using var connection = new SqliteConnection(connectionString);
        await connection.ExecuteAsync(new CommandDefinition("""
            CREATE TABLE IF NOT EXISTS CardProgress (
                UserId TEXT NOT NULL REFERENCES AspNetUsers (Id) ON DELETE CASCADE,
                CardId TEXT NOT NULL,
                Rating TEXT NOT NULL,
                Step INTEGER NOT NULL,
                RatedAt INTEGER NOT NULL,
                DueAt INTEGER NOT NULL,
                PRIMARY KEY (UserId, CardId)
            );
            """, cancellationToken: cancellationToken));
    }

    public async Task<IReadOnlyList<CardProgress>> GetAsync(string learnerId, CancellationToken cancellationToken = default)
    {
        await using var connection = new SqliteConnection(connectionString);
        var rows = await connection.QueryAsync<Row>(new CommandDefinition("""
            SELECT CardId, Rating, Step, RatedAt, DueAt FROM CardProgress WHERE UserId = @learnerId ORDER BY CardId
            """, new { learnerId }, cancellationToken: cancellationToken));
        return rows.Select(row => new CardProgress(row.CardId, row.Rating, (int)row.Step,
            DateTimeOffset.FromUnixTimeMilliseconds(row.RatedAt), DateTimeOffset.FromUnixTimeMilliseconds(row.DueAt))).ToList();
    }

    public async Task SaveAsync(string learnerId, IReadOnlyList<CardProgress> cards, CancellationToken cancellationToken = default)
    {
        await using var connection = new SqliteConnection(connectionString);
        await connection.OpenAsync(cancellationToken);
        await using var transaction = await connection.BeginTransactionAsync(cancellationToken);
        await connection.ExecuteAsync(new CommandDefinition("""
            INSERT INTO CardProgress (UserId, CardId, Rating, Step, RatedAt, DueAt)
            SELECT @UserId, @CardId, @Rating, @Step, @RatedAt, @DueAt
            WHERE EXISTS (
                SELECT 1 FROM ConceptDecks, json_each(ConceptDecks.DocumentJson, '$.cards') AS Card
                WHERE json_extract(Card.value, '$.id') = @CardId)
            ON CONFLICT (UserId, CardId) DO UPDATE SET
                Rating = excluded.Rating, Step = excluded.Step, RatedAt = excluded.RatedAt, DueAt = excluded.DueAt
            WHERE excluded.RatedAt >= CardProgress.RatedAt
            """, cards.Select(card => new
        {
            UserId = learnerId,
            card.CardId,
            card.Rating,
            card.Step,
            RatedAt = card.RatedAt.ToUnixTimeMilliseconds(),
            DueAt = card.DueAt.ToUnixTimeMilliseconds(),
        }), transaction, cancellationToken: cancellationToken));
        await transaction.CommitAsync(cancellationToken);
    }
}
