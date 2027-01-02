using System.Net.Http.Json;
using DevWiki.Api.Accounts;
using Microsoft.AspNetCore.Mvc.Testing;

namespace DevWiki.Api.Tests;

/// <summary>Keeps cookies like a browser, including Secure ones, which HttpClient would drop over HTTP.</summary>
internal sealed class Browser(WebApplicationFactory<Program> api, string address = "192.0.2.9")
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

    public Task<HttpResponseMessage> SendPostAsync(string action, string? email, string? password, string? token) =>
        SendPostAsync($"/api/v1/account/{action}", new Credentials(email, password), token);

    /// <summary>Posts any body as JSON. Leave the token out to test that the request is refused.</summary>
    public Task<HttpResponseMessage> SendPostAsync(string path, object body, string? token)
    {
        var request = new HttpRequestMessage(HttpMethod.Post, path) { Content = JsonContent.Create(body) };
        if (token is not null) request.Headers.Add(AccountServices.AntiforgeryHeader, token);
        return SendAsync(request);
    }

    public Task<HttpResponseMessage> GetAsync(string path) => SendAsync(new HttpRequestMessage(HttpMethod.Get, path));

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
