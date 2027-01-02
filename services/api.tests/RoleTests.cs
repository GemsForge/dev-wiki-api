using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Nodes;
using DevWiki.Api.Accounts;
using DevWiki.Api.Content;
using DevWiki.Api.Endpoints;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.Routing;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace DevWiki.Api.Tests;

/// <summary>Who may do what: guests read, learners own their data, authors edit content (#57).</summary>
public sealed class RoleTests : IDisposable
{
    private const string Email = "author@example.test";
    private const string Password = "a long synthetic one";
    private const string Deck = "/api/v1/concepts/entry-point/deck";
    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web) { AllowOutOfOrderMetadataProperties = true };
    private readonly string directory = Directory.CreateTempSubdirectory("dev-wiki-roles-").FullName;

    public void Dispose() => Directory.Delete(directory, recursive: true);

    [Fact]
    public void EveryRouteThatChangesSomethingNeedsSignInExceptTheAccountRoutes()
    {
        using var api = StartApi();
        var open = api.Services.GetRequiredService<EndpointDataSource>().Endpoints.OfType<RouteEndpoint>()
            .Where(route => route.Metadata.GetMetadata<IHttpMethodMetadata>()?.HttpMethods.All(method => method == "GET") != true)
            .Where(route => route.Metadata.GetMetadata<IAuthorizeData>() is null || route.Metadata.GetMetadata<IAllowAnonymous>() is not null)
            .Select(route => route.RoutePattern.RawText);

        Assert.Equal(["/api/v1/account/login", "/api/v1/account/logout", "/api/v1/account/register"], open.Order());
    }

    [Theory]
    [InlineData("")]
    [InlineData("/deck")]
    [InlineData("/checks")]
    public async Task OnlyAnAuthorCanEdit(string document)
    {
        await using var api = StartApi();
        var browser = new Browser(api);
        var path = $"/api/v1/concepts/entry-point{document}";

        Assert.Equal(HttpStatusCode.Unauthorized, (await PutAsync(browser, path, new { })).StatusCode);
        await browser.PostAsync("register", Email, Password);
        Assert.Equal(HttpStatusCode.Forbidden, (await PutAsync(browser, path, new { })).StatusCode);
        await MakeAuthorAsync(api, browser);
        Assert.Equal(HttpStatusCode.BadRequest, (await PutAsync(browser, path, new { })).StatusCode);
    }

    [Fact]
    public async Task AnAuthorsEditsAreSavedAndSurviveARestart()
    {
        var concept = SeedConcepts.All.Single(item => item.Id == "entry-point") with { Title = "Where it starts" };
        var deck = SeedConceptDecks.All.Single(item => item.ConceptId == "entry-point");
        deck = deck with { Cards = [deck.Cards[0] with { Question = "An edited question?" }] };
        var checks = SeedConceptChecks.EntryPoint with { Checks = [SeedConceptChecks.EntryPoint.Checks[0] with { Prompt = "An edited prompt." }] };
        await using (var api = StartApi())
        {
            var author = await SignInAuthorAsync(api);
            Assert.Equal(HttpStatusCode.NoContent, (await PutAsync(author, "/api/v1/concepts/entry-point", concept)).StatusCode);
            Assert.Equal(HttpStatusCode.NoContent, (await PutAsync(author, Deck, deck)).StatusCode);
            Assert.Equal(HttpStatusCode.NoContent, (await PutAsync(author, "/api/v1/concepts/entry-point/checks", checks)).StatusCode);
        }

        await using var restarted = StartApi();
        var saved = (await restarted.CreateClient().GetFromJsonAsync<WikiConcept>("/api/v1/concepts/entry-point", Json))!;
        Assert.Equal("Where it starts", saved.Title);
        Assert.Equal("An edited question?", Assert.Single(saved.Deck!.Cards).Question);
        Assert.Equal("An edited prompt.", Assert.Single(saved.Checks!).Prompt);
    }

    [Theory]
    [InlineData("not json", "invalid")]
    [InlineData("null", "empty item")]
    [InlineData("""{"schemaVersion":1,"conceptId":"entry-point"}""", "cards")]
    [InlineData("""{"schemaVersion":1,"conceptId":"entry-point","cards":null}""", "cards")]
    [InlineData("""{"schemaVersion":1,"conceptId":"entry-point","cards":[null]}""", "empty item")]
    [InlineData("""{"schemaVersion":2,"conceptId":"data-access","cards":[]}""", "schemaVersion 1", "'data-access'", "no cards")]
    public async Task AnInvalidDeckIsRefusedWithTheReasonsAndChangesNothing(string body, params string[] reasons)
    {
        await using var api = StartApi();
        var author = await SignInAuthorAsync(api);
        var before = await api.CreateClient().GetStringAsync("/api/v1/concepts/entry-point");

        var response = await SendPutAsync(author, Deck, new StringContent(body));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var errors = string.Join(" ", (await response.Content.ReadFromJsonAsync<ContentProblem>())!.Errors);
        Assert.All(reasons, reason => Assert.Contains(reason, errors));
        Assert.Equal(before, await api.CreateClient().GetStringAsync("/api/v1/concepts/entry-point"));
    }

    [Fact]
    public async Task AConceptAsReadIsRefusedUntilItsDeckAndChecksAreLeftOut()
    {
        await using var api = StartApi();
        var author = await SignInAuthorAsync(api);
        var concept = JsonNode.Parse(await api.CreateClient().GetStringAsync("/api/v1/concepts/entry-point"))!.AsObject();

        var refused = await PutAsync(author, "/api/v1/concepts/entry-point", concept);
        concept.Remove("deck");
        concept.Remove("checks");

        Assert.Equal(HttpStatusCode.BadRequest, refused.StatusCode);
        Assert.Contains("own route", await refused.Content.ReadAsStringAsync());
        Assert.Equal(HttpStatusCode.NoContent, (await PutAsync(author, "/api/v1/concepts/entry-point", concept)).StatusCode);
    }

    [Fact]
    public async Task ACheckOfAnUnknownTypeIsRefusedAndAMissingConceptIsNotFound()
    {
        await using var api = StartApi();
        var author = await SignInAuthorAsync(api);
        var deck = SeedConceptDecks.All[0] with { ConceptId = "no-such-concept" };

        var check = await PutAsync(author, "/api/v1/concepts/entry-point/checks",
            new { schemaVersion = 1, conceptId = "entry-point", checks = new[] { new { type = "essay", id = "x", prompt = "Write." } } });

        Assert.Equal(HttpStatusCode.BadRequest, check.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await PutAsync(author, "/api/v1/concepts/no-such-concept/deck", deck)).StatusCode);
    }

    [Fact]
    public async Task AnEditWithoutAnAntiforgeryTokenIsRefused()
    {
        await using var api = StartApi();
        var author = await SignInAuthorAsync(api);

        var response = await author.SendAsync(new HttpRequestMessage(HttpMethod.Put, Deck) { Content = JsonContent.Create(SeedConceptDecks.All[0]) });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Contains("out of date", await response.Content.ReadAsStringAsync());
    }

    [Theory]
    [InlineData(Email, "not the password")]
    [InlineData("nobody@example.test", Password)]
    public async Task GivingTheAuthorRoleTakesTheAccountsPassword(string email, string password)
    {
        await using var api = StartApi();
        var browser = new Browser(api);
        await browser.PostAsync("register", Email, Password);

        Assert.Equal(1, await RunAsync(api, password, AuthorCommand.Make, email));

        await browser.PostAsync("login", Email, Password);
        Assert.Equal(HttpStatusCode.Forbidden, (await PutAsync(browser, Deck, new { })).StatusCode);
    }

    [Fact]
    public async Task TheAuthorRoleCanBeTakenAway()
    {
        await using var api = StartApi();
        var author = await SignInAuthorAsync(api);

        Assert.Equal(0, await RunAsync(api, null, AuthorCommand.Remove, Email));
        await author.PostAsync("login", Email, Password);

        Assert.Equal(HttpStatusCode.Forbidden, (await PutAsync(author, Deck, new { })).StatusCode);
        Assert.Equal(1, await RunAsync(api, null, AuthorCommand.Remove, Email));
        Assert.Equal(1, await RunAsync(api, null, AuthorCommand.Make));
        Assert.Null(await RunAsync(api, null, "--urls", "http://localhost"));
    }

    [Fact]
    public void EverySeededConceptFollowsTheConceptRules()
    {
        var stackKeys = StackCatalog.All.Select(stack => stack.Key).ToHashSet();
        Assert.All(SeedConcepts.All, concept => Assert.Empty(ConceptRules.Validate(concept, stackKeys)));
        Assert.Equal(2, ConceptRules.Validate(SeedConcepts.All[0] with { Title = " ", ReadTimeMinutes = 0 }, stackKeys).Count);
    }

    private static async Task<Browser> SignInAuthorAsync(WebApplicationFactory<Program> api)
    {
        var browser = new Browser(api);
        await browser.PostAsync("register", Email, Password);
        await MakeAuthorAsync(api, browser);
        return browser;
    }

    private static async Task MakeAuthorAsync(WebApplicationFactory<Program> api, Browser browser)
    {
        Assert.Equal(0, await RunAsync(api, Password, AuthorCommand.Make, Email));
        await browser.PostAsync("login", Email, Password);
    }

    private static Task<int?> RunAsync(WebApplicationFactory<Program> api, string? password, params string[] args) =>
        AuthorCommand.TryRunAsync(api.Services, args, () => password, TextWriter.Null);

    private static Task<HttpResponseMessage> PutAsync(Browser browser, string path, object document) =>
        SendPutAsync(browser, path, JsonContent.Create(document, document.GetType(), options: Json));

    private static async Task<HttpResponseMessage> SendPutAsync(Browser browser, string path, HttpContent content)
    {
        var request = new HttpRequestMessage(HttpMethod.Put, path) { Content = content };
        request.Headers.Add(AccountServices.AntiforgeryHeader, (await browser.GetSessionAsync()).CsrfToken);
        return await browser.SendAsync(request);
    }

    private WebApplicationFactory<Program> StartApi() =>
        new WebApplicationFactory<Program>().WithWebHostBuilder(host => host
            .UseSetting("ConnectionStrings:WikiDatabase", $"Data Source={Path.Combine(directory, "wiki.db")};Pooling=False")
            .UseSetting("ACCOUNT_ATTEMPTS_PER_MINUTE", "100"));
}
