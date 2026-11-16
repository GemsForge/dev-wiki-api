using System.Text.Json;
using Dapper;
using DevWiki.Api.Data;
using DevWiki.Api.Endpoints;
using Microsoft.AspNetCore.Http;
using Microsoft.Data.Sqlite;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace DevWiki.Api.Tests;

public sealed class WikiTopicEndpointTests
{
    [Fact]
    public async Task GetBySlugReturnsTheProgramEntryPointTopicFromTheRepository()
    {
        await using var database = await TestDatabase.CreateAsync();

        var result = await WikiTopicEndpoints.GetBySlugAsync(
            "program-entry-point", database.Repository, CancellationToken.None);
        var response = await ExecuteAsync(result);
        using var document = JsonDocument.Parse(response.Body);

        Assert.Equal(StatusCodes.Status200OK, response.StatusCode);
        Assert.Equal("program-entry-point", document.RootElement.GetProperty("slug").GetString());
        Assert.Equal("What belongs in Program.cs?", document.RootElement.GetProperty("title").GetString());
        Assert.Equal(4, document.RootElement.GetProperty("sections").GetArrayLength());
        foreach (var section in document.RootElement.GetProperty("sections").EnumerateArray())
            Assert.False(string.IsNullOrWhiteSpace(section.GetProperty("code").GetString()));
        var questions = document.RootElement.GetProperty("quizQuestions").EnumerateArray().ToArray();
        Assert.Equal(3, questions.Length);
        foreach (var question in questions)
            foreach (var option in question.GetProperty("options").EnumerateArray())
                Assert.False(string.IsNullOrWhiteSpace(option.GetProperty("explanation").GetString()));
    }

    [Fact]
    public async Task GetBySlugReturnsTheDocumentedNotFoundResponseForAnUnknownTopic()
    {
        await using var database = await TestDatabase.CreateAsync();

        var result = await WikiTopicEndpoints.GetBySlugAsync(
            "unknown-topic", database.Repository, CancellationToken.None);
        var response = await ExecuteAsync(result);
        using var document = JsonDocument.Parse(response.Body);

        Assert.Equal(StatusCodes.Status404NotFound, response.StatusCode);
        Assert.Equal("Learning topic not found.", document.RootElement.GetProperty("message").GetString());
    }

    [Fact]
    public async Task ExistingProgramEntryPointContentIsUpgradedWithoutReplacingItsCustomizedTitle()
    {
        await using var database = await TestDatabase.CreateAsync();
        await using (var connection = new SqliteConnection(database.ConnectionString))
        {
            await connection.OpenAsync();
            await connection.ExecuteAsync("""
                UPDATE WikiTopics
                SET Title = 'My curated startup guide', Summary = 'Old summary', SectionsJson = '[]',
                    QuizJson = '{}', ExerciseJson = '{}', QuizQuestionsJson = NULL, ContextJson = NULL
                WHERE Slug = 'program-entry-point'
                """);
        }

        await database.Repository.InitializeAsync();

        var upgraded = await database.Repository.GetTopicAsync("program-entry-point");
        Assert.Equal("My curated startup guide", upgraded?.Title);
        Assert.Equal(4, upgraded?.Sections.Count);
        Assert.All(upgraded!.Sections, section => Assert.False(string.IsNullOrWhiteSpace(section.Code)));
        Assert.Equal(3, upgraded.QuizQuestions?.Count);
        Assert.All(upgraded.QuizQuestions!, question =>
            Assert.All(question.Options, option => Assert.False(string.IsNullOrWhiteSpace(option.Explanation))));
        Assert.Contains("Why does the health route", upgraded.Exercise.Reflection);

        await database.Repository.InitializeAsync();
        Assert.Equal("My curated startup guide", (await database.Repository.GetTopicAsync("program-entry-point"))?.Title);
    }

    private static async Task<(int StatusCode, string Body)> ExecuteAsync(IResult result)
    {
        var context = new DefaultHttpContext();
        using var services = new ServiceCollection().AddLogging().AddOptions().BuildServiceProvider();
        context.RequestServices = services;
        await using var body = new MemoryStream();
        context.Response.Body = body;
        await result.ExecuteAsync(context);
        body.Position = 0;
        using var reader = new StreamReader(body);
        return (context.Response.StatusCode, await reader.ReadToEndAsync());
    }

    private sealed class TestDatabase : IAsyncDisposable
    {
        private readonly string directory;
        public WikiContentRepository Repository { get; }

        private TestDatabase(string directory)
        {
            this.directory = directory;
            ConnectionString = $"Data Source={Path.Combine(directory, "topics.db")}";
            Repository = new WikiContentRepository(ConnectionString);
        }

        public string ConnectionString { get; }

        public static async Task<TestDatabase> CreateAsync()
        {
            var directory = Path.Combine(Path.GetTempPath(), $"dev-wiki-topic-tests-{Guid.NewGuid():N}");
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
