using System.Text.Json;
using Dapper;
using DevWiki.Api.Content;
using DevWiki.Api.Data;
using Microsoft.Data.Sqlite;
using Xunit;

namespace DevWiki.Api.Tests;

public sealed class WebApiMapSeedTests
{
    private static readonly IReadOnlySet<string> StackKeys = StackCatalog.All.Select(stack => stack.Key).ToHashSet();
    private static readonly IReadOnlySet<string> CSharpStacks = new HashSet<string> { "csharp-dotnet", "dapper" };

    [Fact]
    public async Task EveryPartHasAConceptADeckOfThreeValidCardsAndAValidCheck()
    {
        await using var database = await TestDatabase.CreateAsync();
        var map = (await database.Repository.GetMapAsync("web-api"))!;
        var partIds = map.Parts.Select(part => part.Id).ToHashSet();

        Assert.Equal(6, map.Parts.Count);
        foreach (var part in map.Parts)
        {
            var concept = await database.Repository.GetConceptAsync(part.ConceptId);
            Assert.True(concept is not null, $"{part.Id} has no concept");
            Assert.True(concept.Deck!.Cards.Count >= 3, $"{part.Id} has fewer than 3 cards");
            Assert.Empty(DeckRules.Validate(concept.Deck, StackKeys));
            Assert.NotEmpty(concept.Checks!);
            Assert.Empty(CheckRules.Validate(new ConceptCheckSet(1, concept.Id, concept.Checks!), StackKeys, partIds));

            var stacks = concept.Deck.Cards.SelectMany(card => card.WhereYoullFindIt).Select(location => location.StackKey).ToHashSet();
            Assert.True(stacks.Overlaps(CSharpStacks), $"{part.Id} has no C#/.NET example");
            Assert.True(stacks.Except(CSharpStacks).Any(), $"{part.Id} has no example from another stack");
        }
    }

    [Fact]
    public async Task EveryLayerHasAnEntryForEveryPart()
    {
        await using var database = await TestDatabase.CreateAsync();
        var map = (await database.Repository.GetMapAsync("web-api"))!;

        Assert.Equal(3, map.Layers!.Count);
        Assert.All(map.Layers, layer => Assert.Equal(map.Parts.Select(part => part.Id).Order(), layer.Entries.Select(entry => entry.PartId).Order()));
    }

    [Fact]
    public void CardIdsAndCheckIdsAreUniqueAcrossTheSeed()
    {
        var cardIds = SeedConceptDecks.All.SelectMany(deck => deck.Cards).Select(card => card.Id).ToArray();
        var checkIds = SeedConceptChecks.All.SelectMany(set => set.Checks).Select(check => check.Id).ToArray();

        Assert.Equal(cardIds.Length, cardIds.Distinct().Count());
        Assert.Equal(checkIds.Length, checkIds.Distinct().Count());
    }

    [Fact]
    public async Task SeedingNeverOverwritesExistingContent()
    {
        await using var database = await TestDatabase.CreateAsync();
        var options = new JsonSerializerOptions(JsonSerializerDefaults.Web);
        var deck = WebApiMapSeed.Decks.Single(item => item.ConceptId == "dtos");
        var checks = WebApiMapSeed.Checks.Single(item => item.ConceptId == "dtos");
        await using (var connection = new SqliteConnection(database.ConnectionString))
        {
            await connection.OpenAsync();
            await connection.ExecuteAsync("UPDATE ConceptDecks SET DocumentJson = @Document WHERE ConceptId = 'dtos'",
                new { Document = JsonSerializer.Serialize(deck with { Cards = [deck.Cards[0] with { Answer = "Author answer." }] }, options) });
            await connection.ExecuteAsync("UPDATE ConceptChecks SET DocumentJson = @Document WHERE ConceptId = 'dtos'",
                new { Document = JsonSerializer.Serialize(checks with { Checks = [] }, options) });
        }

        await database.Repository.InitializeAsync();
        var concept = (await database.Repository.GetConceptAsync("dtos"))!;

        Assert.Equal("Author answer.", Assert.Single(concept.Deck!.Cards).Answer);
        Assert.Empty(concept.Checks!);
    }

    private sealed class TestDatabase : IAsyncDisposable
    {
        private readonly string directory;
        public string ConnectionString { get; }
        public WikiContentRepository Repository { get; }

        private TestDatabase(string directory)
        {
            this.directory = directory;
            ConnectionString = $"Data Source={Path.Combine(directory, "seed.db")};Pooling=False";
            Repository = new WikiContentRepository(ConnectionString);
        }

        public static async Task<TestDatabase> CreateAsync()
        {
            var directory = Path.Combine(Path.GetTempPath(), $"dev-wiki-seed-tests-{Guid.NewGuid():N}");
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
