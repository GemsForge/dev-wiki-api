using System.Net;
using System.Net.Http.Json;
using Dapper;
using DevWiki.Api.Progress;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Data.Sqlite;
using Xunit;

namespace DevWiki.Api.Tests;

/// <summary>Saved progress through the whole request pipeline, each test on its own database (#52).</summary>
public sealed class ProgressEndpointTests : IDisposable
{
    private const string Path = "/api/v1/progress";
    private const string Password = "a long synthetic one";
    private const string FirstCard = "entry-point-what-runs-first";
    private const string SecondCard = "entry-point-register-before-build";
    private static readonly DateTimeOffset Yesterday = DateTimeOffset.FromUnixTimeMilliseconds(DateTimeOffset.UtcNow.AddDays(-1).ToUnixTimeMilliseconds());
    private readonly string directory = Directory.CreateTempSubdirectory("dev-wiki-progress-").FullName;

    private string ConnectionString => $"Data Source={System.IO.Path.Combine(directory, "wiki.db")};Pooling=False";

    public void Dispose() => Directory.Delete(directory, recursive: true);

    [Fact]
    public async Task RatingsAreThereAgainAfterSigningOutAndInAndARestart()
    {
        var saved = Rated(FirstCard, "got", Yesterday, step: 2);
        await using (var api = StartApi())
        {
            var browser = await SignUpAsync(api, "learner@example.test");
            Assert.Empty(await ReadAsync(browser));
            Assert.Equal([saved], await SaveAsync(browser, saved));
            await browser.PostAsync("logout");
        }

        await using var restarted = StartApi();
        var later = new Browser(restarted);
        await later.PostAsync("login", "learner@example.test", Password);
        Assert.Equal([saved], await ReadAsync(later));
    }

    [Fact]
    public async Task ALearnerNeverSeesOrChangesAnothersProgress()
    {
        await using var api = StartApi();
        var first = await SignUpAsync(api, "first@example.test");
        var second = await SignUpAsync(api, "second@example.test");
        var firsts = Rated(FirstCard, "got", Yesterday);
        await SaveAsync(first, firsts);

        Assert.Empty(await ReadAsync(second));
        var seconds = Rated(FirstCard, "learning", Yesterday.AddHours(1));
        Assert.Equal([seconds], await SaveAsync(second, seconds));
        Assert.Equal([firsts], await ReadAsync(first));
    }

    [Fact]
    public async Task AGuestIsRefused()
    {
        await using var api = StartApi();
        var guest = new Browser(api);
        var token = (await guest.GetSessionAsync()).CsrfToken;

        Assert.Equal(HttpStatusCode.Unauthorized, (await guest.GetAsync(Path)).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized,
            (await guest.SendPostAsync(Path, new LearnerProgress([Rated(FirstCard, "got", Yesterday)]), token)).StatusCode);
    }

    [Fact]
    public async Task SavingWithoutAnAntiforgeryTokenIsRefused()
    {
        await using var api = StartApi();
        var browser = await SignUpAsync(api, "learner@example.test");

        var response = await browser.SendPostAsync(Path, new LearnerProgress([Rated(FirstCard, "got", Yesterday)]), token: null);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Empty(await ReadAsync(browser));
    }

    [Fact]
    public async Task TheNewestRatingOfEachCardWins()
    {
        await using var api = StartApi();
        var browser = await SignUpAsync(api, "learner@example.test");
        var newest = Rated(FirstCard, "almost", Yesterday);
        await SaveAsync(browser, newest);

        var older = Rated(FirstCard, "got", Yesterday.AddHours(-1));
        var other = Rated(SecondCard, "learning", Yesterday.AddHours(-1));
        Assert.Equal([other, newest], await SaveAsync(browser, older, other));

        var newer = Rated(FirstCard, "got", Yesterday.AddHours(1));
        Assert.Equal([other, newer], await SaveAsync(browser, newer));
    }

    [Fact]
    public async Task ARatingFromAFastClockDoesNotBlockLaterOnes()
    {
        await using var api = StartApi();
        var browser = await SignUpAsync(api, "learner@example.test");

        var card = Assert.Single(await SaveAsync(browser, Rated(FirstCard, "got", DateTimeOffset.UtcNow.AddYears(3))));

        Assert.True(card.RatedAt <= DateTimeOffset.UtcNow);
        Assert.True(card.DueAt <= DateTimeOffset.UtcNow + ProgressRules.MaximumWait);
        Assert.Equal("learning", Assert.Single(await SaveAsync(browser, Rated(FirstCard, "learning", DateTimeOffset.UtcNow))).Rating);
    }

    [Fact]
    public async Task ACardThatIsInNoDeckIsLeftOut()
    {
        await using var api = StartApi();
        var browser = await SignUpAsync(api, "learner@example.test");
        var known = Rated(FirstCard, "got", Yesterday);

        Assert.Equal([known], await SaveAsync(browser, known, Rated("a-card-that-was-removed", "got", Yesterday)));
    }

    [Theory]
    [InlineData("""{}""")]
    [InlineData("""{"cards":[null]}""")]
    [InlineData("""{"cards":[{"cardId":"","rating":"got","step":1,"ratedAt":"2027-01-01T00:00:00Z","dueAt":"2027-01-02T00:00:00Z"}]}""")]
    [InlineData("""{"cards":[{"cardId":"a","rating":"easy","step":1,"ratedAt":"2027-01-01T00:00:00Z","dueAt":"2027-01-02T00:00:00Z"}]}""")]
    [InlineData("""{"cards":[{"cardId":"a","rating":"got","step":-1,"ratedAt":"2027-01-01T00:00:00Z","dueAt":"2027-01-02T00:00:00Z"}]}""")]
    [InlineData("""{"cards":[{"cardId":"a","rating":"got","step":1,"ratedAt":"soon","dueAt":"2027-01-02T00:00:00Z"}]}""")]
    public async Task ARequestThatMakesNoSenseIsRefused(string body)
    {
        await using var api = StartApi();
        var browser = await SignUpAsync(api, "learner@example.test");

        var response = await browser.SendPostAsync(Path, System.Text.Json.JsonDocument.Parse(body).RootElement, (await browser.GetSessionAsync()).CsrfToken);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task DeletingAnAccountDeletesItsProgress()
    {
        await using var api = StartApi();
        await SaveAsync(await SignUpAsync(api, "learner@example.test"), Rated(FirstCard, "got", Yesterday));
        await using var connection = new SqliteConnection(ConnectionString);

        await connection.ExecuteAsync("DELETE FROM AspNetUsers");

        Assert.Equal(0, await connection.ExecuteScalarAsync<long>("SELECT COUNT(*) FROM CardProgress"));
    }

    private static CardProgress Rated(string cardId, string rating, DateTimeOffset ratedAt, int step = 1) =>
        new(cardId, rating, step, ratedAt, ratedAt.AddDays(3));

    private static async Task<Browser> SignUpAsync(WebApplicationFactory<Program> api, string email)
    {
        var browser = new Browser(api);
        Assert.Equal(HttpStatusCode.NoContent, (await browser.PostAsync("register", email, Password)).StatusCode);
        return browser;
    }

    private static async Task<IReadOnlyList<CardProgress>> ReadAsync(Browser browser) =>
        (await (await browser.GetAsync(Path)).Content.ReadFromJsonAsync<LearnerProgress>())!.Cards;

    private static async Task<IReadOnlyList<CardProgress>> SaveAsync(Browser browser, params CardProgress[] cards)
    {
        var response = await browser.SendPostAsync(Path, new LearnerProgress(cards), (await browser.GetSessionAsync()).CsrfToken);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        return (await response.Content.ReadFromJsonAsync<LearnerProgress>())!.Cards;
    }

    private WebApplicationFactory<Program> StartApi() =>
        new WebApplicationFactory<Program>().WithWebHostBuilder(host => host
            .UseSetting("ConnectionStrings:WikiDatabase", ConnectionString)
            .UseSetting("ACCOUNT_ATTEMPTS_PER_MINUTE", "100"));
}
