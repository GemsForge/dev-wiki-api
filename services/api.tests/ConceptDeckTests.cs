using System.Text.Json;
using Dapper;
using DevWiki.Api.Content;
using DevWiki.Api.Data;
using Microsoft.Data.Sqlite;
using Xunit;

namespace DevWiki.Api.Tests;

public sealed class ConceptDeckTests
{
    private static readonly IReadOnlySet<string> StackKeys = StackCatalog.All.Select(stack => stack.Key).ToHashSet();

    [Fact]
    public async Task ConceptIncludesItsDeckWithCompleteCards()
    {
        await using var database = await TestDatabase.CreateAsync();

        var concept = (await database.Repository.GetConceptAsync("entry-point"))!;

        Assert.NotNull(concept.Deck);
        Assert.Equal("entry-point", concept.Deck.ConceptId);
        Assert.True(concept.Deck.Cards.Count >= 3);
        Assert.Equal(concept.Deck.Cards.Select(card => card.Number).Order(), concept.Deck.Cards.Select(card => card.Number));
        Assert.All(concept.Deck.Cards, card =>
        {
            Assert.False(string.IsNullOrWhiteSpace(card.Question));
            Assert.False(string.IsNullOrWhiteSpace(card.Answer));
            Assert.InRange(card.FlowSteps.Count, 2, 4);
            Assert.Contains(card.Rarity, CardRarities.All);
            Assert.True(card.WhereYoullFindIt.Select(location => location.StackKey).Distinct().Count() >= 2);
        });
        Assert.Empty(DeckRules.Validate(concept.Deck, StackKeys));
    }

    [Fact]
    public async Task ConceptWithoutAStoredDeckReturnsAnEmptyDeck()
    {
        await using var database = await TestDatabase.CreateAsync();

        var concept = (await database.Repository.GetConceptAsync("testing"))!;

        Assert.NotNull(concept.Deck);
        Assert.Empty(concept.Deck.Cards);
    }

    [Fact]
    public async Task ConceptListStaysASummaryWithoutDecks()
    {
        await using var database = await TestDatabase.CreateAsync();
        var json = JsonSerializer.Serialize(await database.Repository.GetConceptsAsync(), new JsonSerializerOptions(JsonSerializerDefaults.Web));

        Assert.DoesNotContain("\"deck\"", json);
    }

    [Fact]
    public async Task ReinitializingKeepsAnAuthorsEditedDeck()
    {
        await using var database = await TestDatabase.CreateAsync();
        var deck = SeedConceptDecks.EntryPoint;
        var edited = deck with { Cards = [deck.Cards[0] with { Question = "My question?" }] };
        await using (var connection = new SqliteConnection(database.ConnectionString))
        {
            await connection.OpenAsync();
            await connection.ExecuteAsync("UPDATE ConceptDecks SET DocumentJson = @Document WHERE ConceptId = 'entry-point'",
                new { Document = JsonSerializer.Serialize(edited, new JsonSerializerOptions(JsonSerializerDefaults.Web)) });
        }

        await database.Repository.InitializeAsync();

        var card = Assert.Single((await database.Repository.GetConceptAsync("entry-point"))!.Deck!.Cards);
        Assert.Equal("My question?", card.Question);
    }

    [Fact]
    public async Task UnsupportedDeckVersionIsRejected()
    {
        await using var database = await TestDatabase.CreateAsync();
        await using (var connection = new SqliteConnection(database.ConnectionString))
        {
            await connection.OpenAsync();
            await connection.ExecuteAsync("UPDATE ConceptDecks SET SchemaVersion = 2 WHERE ConceptId = 'entry-point'");
        }

        await Assert.ThrowsAsync<UnsupportedContentVersionException>(() => database.Repository.GetConceptAsync("entry-point"));
    }

    [Fact]
    public void ValidationReportsBrokenCards()
    {
        var card = SeedConceptDecks.EntryPoint.Cards[0];
        var deck = new ConceptDeck(1, "entry-point",
        [
            card with { FlowSteps = ["Only one"] },
            card with { Id = "second", Rarity = "mythic", FlowSteps = ["1", "2", "3", "4", "5"], WhereYoullFindIt = [new("cobol", "Somewhere")] }
        ]);

        var errors = DeckRules.Validate(deck, StackKeys);

        Assert.Contains(errors, error => error.Contains("repeats card number"));
        Assert.Contains(errors, error => error.Contains("1 flow steps"));
        Assert.Contains(errors, error => error.Contains("5 flow steps"));
        Assert.Contains(errors, error => error.Contains("unknown rarity"));
        Assert.Contains(errors, error => error.Contains("unknown stack 'cobol'"));
    }

    private sealed class TestDatabase : IAsyncDisposable
    {
        private readonly string directory;
        public string ConnectionString { get; }
        public WikiContentRepository Repository { get; }

        private TestDatabase(string directory)
        {
            this.directory = directory;
            ConnectionString = $"Data Source={Path.Combine(directory, "decks.db")};Pooling=False";
            Repository = new WikiContentRepository(ConnectionString);
        }

        public static async Task<TestDatabase> CreateAsync()
        {
            var directory = Path.Combine(Path.GetTempPath(), $"dev-wiki-deck-tests-{Guid.NewGuid():N}");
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
