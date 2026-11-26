using System.Text.Json;
using DevWiki.Api.Content;
using DevWiki.Api.Data;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace DevWiki.Api.Tests;

public sealed class ConceptCheckTests
{
    private static readonly IReadOnlySet<string> StackKeys = StackCatalog.All.Select(stack => stack.Key).ToHashSet();
    private static readonly IReadOnlySet<string> PartIds = SeedProjectMaps.WebApi.Parts.Select(part => part.Id).ToHashSet();

    [Fact]
    public async Task ConceptIsReturnedWithMatchAndPlaceItChecks()
    {
        await using var database = await TestDatabase.CreateAsync();

        var concept = (await database.Repository.GetConceptAsync("entry-point"))!;

        Assert.NotNull(concept.Checks);
        var match = Assert.Single(concept.Checks.OfType<MatchCheck>());
        var placeIt = Assert.Single(concept.Checks.OfType<PlaceItCheck>());
        Assert.True(match.Items.Select(item => item.StackKey).Distinct().Count() >= 2);
        Assert.Equal(match.Items.Select(item => item.Id).Order(), match.Answers.Select(answer => answer.ItemId).Order());
        Assert.All(match.Answers, answer => Assert.False(string.IsNullOrWhiteSpace(answer.Explanation)));
        Assert.Single(placeIt.Options, option => option.IsCorrect);
        Assert.All(placeIt.Options, option => Assert.False(string.IsNullOrWhiteSpace(option.Explanation)));
        Assert.Empty(CheckRules.Validate(new ConceptCheckSet(1, concept.Id, concept.Checks), StackKeys, PartIds));
    }

    [Fact]
    public async Task ConceptWithoutStoredChecksReturnsAnEmptyList()
    {
        await using var database = await TestDatabase.CreateAsync();

        Assert.Empty((await database.Repository.GetConceptAsync("testing"))!.Checks!);
    }

    [Fact]
    public async Task ChecksSerializeWithATypeTheWebClientCanSwitchOn()
    {
        await using var database = await TestDatabase.CreateAsync();
        var concept = (await database.Repository.GetConceptAsync("entry-point"))!;

        var context = new DefaultHttpContext();
        await using var body = new MemoryStream();
        context.Response.Body = body;
        context.RequestServices = new ServiceCollection().AddLogging().AddOptions()
            .BuildServiceProvider();
        await Results.Ok(concept).ExecuteAsync(context);
        using var document = JsonDocument.Parse(body.ToArray());

        var types = document.RootElement.GetProperty("checks").EnumerateArray().Select(check => check.GetProperty("type").GetString());
        Assert.Equal(new[] { "match", "place-it" }, types);
    }

    [Fact]
    public void StoredJsonWithTheTypeAfterOtherFieldsStillDeserializes()
    {
        const string json = """
            {"schemaVersion":1,"conceptId":"x","checks":[
              {"id":"p","prompt":"Where?","behavior":"b","projectType":"web-api","options":[],"type":"place-it"}]}
            """;
        var options = new JsonSerializerOptions(JsonSerializerDefaults.Web) { AllowOutOfOrderMetadataProperties = true };

        var set = JsonSerializer.Deserialize<ConceptCheckSet>(json, options)!;

        Assert.IsType<PlaceItCheck>(Assert.Single(set.Checks));
    }

    [Fact]
    public void ValidationReportsBrokenChecks()
    {
        var set = new ConceptCheckSet(1, "entry-point",
        [
            new MatchCheck("m", "Match", [new("a", "csharp-dotnet", "A.cs"), new("b", "csharp-dotnet", "B.cs")],
                [new("job", "Job")], [new("a", "missing-job", "")]),
            new PlaceItCheck("p", "Where?", "Behavior", "web-api",
                [new("routing", true, "Yes"), new("logic", true, "Also yes"), new("kitchen", false, "")])
        ]);

        var errors = CheckRules.Validate(set, StackKeys, PartIds);

        Assert.Contains(errors, error => error.Contains("at least two stacks"));
        Assert.Contains(errors, error => error.Contains("exactly one answer for 'b'"));
        Assert.Contains(errors, error => error.Contains("unknown job"));
        Assert.Contains(errors, error => error.Contains("no explanation for 'a'"));
        Assert.Contains(errors, error => error.Contains("exactly one correct option"));
        Assert.Contains(errors, error => error.Contains("unknown part 'kitchen'"));
    }

    private sealed class TestDatabase : IAsyncDisposable
    {
        private readonly string directory;
        public WikiContentRepository Repository { get; }

        private TestDatabase(string directory)
        {
            this.directory = directory;
            Repository = new WikiContentRepository($"Data Source={Path.Combine(directory, "checks.db")};Pooling=False");
        }

        public static async Task<TestDatabase> CreateAsync()
        {
            var directory = Path.Combine(Path.GetTempPath(), $"dev-wiki-check-tests-{Guid.NewGuid():N}");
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
