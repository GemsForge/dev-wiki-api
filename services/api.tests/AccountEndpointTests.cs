using System.Net;
using System.Net.Http.Json;
using Dapper;
using DevWiki.Api.Accounts;
using DevWiki.Api.Data;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Data.Sqlite;
using Xunit;

namespace DevWiki.Api.Tests;

/// <summary>Accounts through the whole request pipeline, each test on its own database (#56).</summary>
public sealed class AccountEndpointTests : IDisposable
{
    private const string Email = "learner@example.test";
    private const string Password = "a long synthetic one";
    private readonly string directory = Directory.CreateTempSubdirectory("dev-wiki-accounts-").FullName;

    private string ConnectionString => $"Data Source={Path.Combine(directory, "wiki.db")};Pooling=False";

    public void Dispose() => Directory.Delete(directory, recursive: true);

    [Fact]
    public async Task SigningUpSignsTheLearnerInWithASafeCookie()
    {
        await using var api = StartApi();
        var browser = new Browser(api);

        var response = await browser.PostAsync("register", Email, Password);

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        var cookie = Assert.Single(response.Headers.GetValues("Set-Cookie"), value => value.StartsWith("devwiki_session="));
        Assert.Contains("secure", cookie);
        Assert.Contains("httponly", cookie);
        Assert.Contains("samesite=lax", cookie);
        var session = await browser.GetSessionAsync();
        Assert.True(session.SignedIn);
        Assert.Equal(Email, session.Email);
    }

    [Fact]
    public async Task SigningOutEndsTheSessionAndSigningInStartsANewOne()
    {
        await using var api = StartApi();
        var browser = new Browser(api);
        await browser.PostAsync("register", Email, Password);

        Assert.Equal(HttpStatusCode.NoContent, (await browser.PostAsync("logout")).StatusCode);
        Assert.False((await browser.GetSessionAsync()).SignedIn);
        Assert.Equal(HttpStatusCode.NoContent, (await browser.PostAsync("login", Email.ToUpperInvariant(), Password)).StatusCode);
        Assert.True((await browser.GetSessionAsync()).SignedIn);
    }

    [Theory]
    [InlineData("register")]
    [InlineData("login")]
    [InlineData("logout")]
    public async Task ChangesWithoutAnAntiforgeryTokenAreRefused(string action)
    {
        await using var api = StartApi();
        var browser = new Browser(api);
        if (action == "logout") await browser.PostAsync("register", Email, Password);

        var response = await browser.SendPostAsync(action, Email, Password, token: null);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal(action == "logout", (await browser.GetSessionAsync()).SignedIn);
    }

    [Fact]
    public async Task ATokenFromBeforeSignInNoLongerWorks()
    {
        await using var api = StartApi();
        var browser = new Browser(api);
        var guestToken = (await browser.GetSessionAsync()).CsrfToken;
        await browser.SendPostAsync("register", Email, Password, guestToken);

        Assert.Equal(HttpStatusCode.BadRequest, (await browser.SendPostAsync("logout", null, null, guestToken)).StatusCode);
    }

    [Theory]
    [InlineData("not-an-email", Password, "email")]
    [InlineData(null, Password, "email")]
    [InlineData(Email, "elevenchars", "password")]
    [InlineData(Email, null, "password")]
    public async Task SignUpNamesTheFieldToFix(string? email, string? password, string field)
    {
        await using var api = StartApi();

        var response = await new Browser(api).PostAsync("register", email, password);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal(field, (await response.Content.ReadFromJsonAsync<AccountProblem>())!.Field);
    }

    [Fact]
    public async Task AnEmailCanOnlyHaveOneAccountAndMayContainAnApostrophe()
    {
        await using var api = StartApi();

        Assert.Equal(HttpStatusCode.NoContent, (await new Browser(api).PostAsync("register", "o'learner@example.test", Password)).StatusCode);
        Assert.Equal(HttpStatusCode.Conflict, (await new Browser(api).PostAsync("register", " O'Learner@example.test ", Password)).StatusCode);
    }

    [Fact]
    public async Task FiveWrongPasswordsPauseSignInWithTheSameAnswerAsAnUnknownEmail()
    {
        await using var api = StartApi();
        await new Browser(api).PostAsync("register", Email, Password);
        var browser = new Browser(api);
        for (var attempt = 0; attempt < 5; attempt++)
            Assert.Equal(HttpStatusCode.Unauthorized, (await browser.PostAsync("login", Email, "the wrong password")).StatusCode);

        var paused = await browser.PostAsync("login", Email, Password);
        var unknown = await browser.PostAsync("login", "nobody@example.test", Password);

        Assert.Equal(HttpStatusCode.Unauthorized, paused.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, unknown.StatusCode);
        Assert.Equal(await unknown.Content.ReadAsStringAsync(), await paused.Content.ReadAsStringAsync());
    }

    [Fact]
    public async Task AttemptsAreLimitedPerVisitor()
    {
        await using var api = StartApi(attemptsPerMinute: 3);
        var first = new Browser(api, address: "192.0.2.1");
        for (var attempt = 0; attempt < 3; attempt++)
            Assert.Equal(HttpStatusCode.Unauthorized, (await first.PostAsync("login", Email, Password)).StatusCode);

        var limited = await first.PostAsync("login", Email, Password);
        var someoneElse = await new Browser(api, address: "192.0.2.2").PostAsync("login", Email, Password);

        Assert.Equal(HttpStatusCode.TooManyRequests, limited.StatusCode);
        Assert.Contains("Too many tries", (await limited.Content.ReadFromJsonAsync<AccountProblem>())!.Message);
        Assert.Equal(HttpStatusCode.Unauthorized, someoneElse.StatusCode);
    }

    [Fact]
    public async Task ARestartKeepsTheLearnerSignedIn()
    {
        Browser browser;
        await using (var api = StartApi())
        {
            browser = new Browser(api);
            await browser.PostAsync("register", Email, Password);
        }

        await using var restarted = StartApi();
        Assert.True((await browser.ConnectTo(restarted).GetSessionAsync()).SignedIn);
    }

    [Fact]
    public async Task AnExistingDatabaseGainsAccountsAndKeepsItsContent()
    {
        await new WikiContentRepository(ConnectionString).InitializeAsync();
        await using var connection = new SqliteConnection(ConnectionString);
        await connection.ExecuteAsync("UPDATE WikiTopics SET Title = 'My customized title' WHERE Slug = 'program-entry-point'");

        await using var api = StartApi();
        Assert.Equal(HttpStatusCode.NoContent, (await new Browser(api).PostAsync("register", Email, Password)).StatusCode);

        Assert.Equal("My customized title", await connection.ExecuteScalarAsync<string>("SELECT Title FROM WikiTopics WHERE Slug = 'program-entry-point'"));
        var stored = await connection.QuerySingleAsync<string>("SELECT PasswordHash FROM AspNetUsers");
        Assert.DoesNotContain(Password, stored);
    }

    private WebApplicationFactory<Program> StartApi(int attemptsPerMinute = 100) =>
        new WebApplicationFactory<Program>().WithWebHostBuilder(host => host
            .UseSetting("ConnectionStrings:WikiDatabase", ConnectionString)
            .UseSetting("ACCOUNT_ATTEMPTS_PER_MINUTE", attemptsPerMinute.ToString()));

    /// <summary>Keeps cookies like a browser, including Secure ones, which HttpClient would drop over HTTP.</summary>
    private sealed class Browser(WebApplicationFactory<Program> api, string address = "192.0.2.9")
    {
        private readonly Dictionary<string, string> cookies = [];
        private HttpClient client = Connect(api);

        private static HttpClient Connect(WebApplicationFactory<Program> api) =>
            api.CreateClient(new WebApplicationFactoryClientOptions { HandleCookies = false });

        public Browser ConnectTo(WebApplicationFactory<Program> other)
        {
            client = Connect(other);
            return this;
        }

        public async Task<AccountSession> GetSessionAsync() =>
            (await (await SendAsync(new HttpRequestMessage(HttpMethod.Get, "/api/v1/account/session")))
                .Content.ReadFromJsonAsync<AccountSession>())!;

        public async Task<HttpResponseMessage> PostAsync(string action, string? email = null, string? password = null) =>
            await SendPostAsync(action, email, password, (await GetSessionAsync()).CsrfToken);

        public Task<HttpResponseMessage> SendPostAsync(string action, string? email, string? password, string? token)
        {
            var request = new HttpRequestMessage(HttpMethod.Post, $"/api/v1/account/{action}")
            {
                Content = JsonContent.Create(new Credentials(email, password)),
            };
            if (token is not null) request.Headers.Add(AccountServices.AntiforgeryHeader, token);
            return SendAsync(request);
        }

        private async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request)
        {
            request.Headers.Add(AccountServices.ClientAddressHeader, address);
            if (cookies.Count > 0) request.Headers.Add("Cookie", string.Join("; ", cookies.Select(cookie => $"{cookie.Key}={cookie.Value}")));
            var response = await client.SendAsync(request);
            if (response.Headers.TryGetValues("Set-Cookie", out var values))
            {
                foreach (var pair in values.Select(value => value.Split(';')[0].Split('=', 2)))
                {
                    if (pair[1].Length == 0) cookies.Remove(pair[0]);
                    else cookies[pair[0]] = pair[1];
                }
            }
            return response;
        }
    }
}
