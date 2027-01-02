using DevWiki.Api.Accounts;
using DevWiki.Api.Content;
using DevWiki.Api.Data;
using DevWiki.Api.Endpoints;
using DevWiki.Api.Progress;

var builder = WebApplication.CreateBuilder(args);
var port = Environment.GetEnvironmentVariable("PORT") ?? "5110";
builder.WebHost.UseUrls($"http://localhost:{port}");

var corsOrigins = builder.Configuration["CORS_ALLOWED_ORIGINS"]?
    .Split(';', StringSplitOptions.TrimEntries | StringSplitOptions.RemoveEmptyEntries)
    .Where(origin => Uri.TryCreate(origin, UriKind.Absolute, out var uri)
        && (uri.Scheme == Uri.UriSchemeHttp || uri.Scheme == Uri.UriSchemeHttps))
    .ToArray()
    ?? ["http://localhost:5173", "http://localhost:5174"];

builder.Services.AddCors(options => options.AddDefaultPolicy(policy =>
    policy.WithOrigins(corsOrigins)
        .AllowAnyHeader()
        .AllowAnyMethod()
        // The local web app runs on another port and has to send the session cookie.
        .AllowCredentials()));

var databaseDirectory = Path.Combine(builder.Environment.ContentRootPath, ".data");
Directory.CreateDirectory(databaseDirectory);
var databasePath = Path.Combine(databaseDirectory, "dev-wiki.db");
var connectionString = builder.Configuration.GetConnectionString("WikiDatabase")
    ?? $"Data Source={databasePath}";
builder.Services.AddSingleton<IWikiContentRepository>(_ => new WikiContentRepository(connectionString));
builder.Services.AddSingleton<ICardProgressRepository>(_ => new CardProgressRepository(connectionString));
builder.Services.AddAccounts(connectionString, builder.Configuration);

var app = builder.Build();
app.UseCors();
app.UseCookiePolicy();
app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();

var repository = app.Services.GetRequiredService<IWikiContentRepository>();
await repository.InitializeAsync();
await app.Services.MigrateAccountsAsync();
await app.Services.GetRequiredService<ICardProgressRepository>().InitializeAsync();
if (await AuthorCommand.TryRunAsync(app.Services, args, AuthorCommand.ReadHiddenPassword, Console.Out) is { } exitCode) return exitCode;

app.MapGet("/health", HealthEndpoints.Get);
// The same path the web app uses behind the Cloudflare proxy, so its version check also works locally (#61).
app.MapGet("/api/health", HealthEndpoints.Get);
app.MapGet("/api/v1/stacks", () => Results.Ok(StackCatalog.All));
app.MapGet("/api/v1/topics", async (string? stack, CancellationToken cancellationToken) =>
    Results.Ok(await repository.GetTopicsAsync(stack, cancellationToken)));
app.MapGet("/api/v1/topics/{slug}", WikiTopicEndpoints.GetBySlugAsync);
app.MapGet("/api/v1/concepts", async (CancellationToken cancellationToken) =>
{
    try
    {
        return Results.Ok(await repository.GetConceptsAsync(cancellationToken));
    }
    catch (UnsupportedContentVersionException exception)
    {
        return Results.UnprocessableEntity(new { message = exception.Message });
    }
    catch (System.Text.Json.JsonException)
    {
        return Results.Problem("Stored concept content is invalid.", statusCode: StatusCodes.Status500InternalServerError);
    }
});
app.MapGet("/api/v1/concepts/{id}", async (string id, CancellationToken cancellationToken) =>
{
    try
    {
        var concept = await repository.GetConceptAsync(id, cancellationToken);
        return concept is null ? Results.NotFound(new { message = "Wiki concept not found." }) : Results.Ok(concept);
    }
    catch (UnsupportedContentVersionException exception)
    {
        return Results.UnprocessableEntity(new { message = exception.Message });
    }
    catch (System.Text.Json.JsonException)
    {
        return Results.Problem("Stored concept content is invalid.", statusCode: StatusCodes.Status500InternalServerError);
    }
});
app.MapGet("/api/v1/maps/{projectType}", ProjectMapEndpoints.GetByProjectTypeAsync);
app.MapGet("/api/v1/technologies", TechnologyEndpoints.GetAllAsync);
app.MapGet("/api/v1/technologies/{key}", TechnologyEndpoints.GetByKeyAsync);
app.MapAccounts();
app.MapProgress();
app.MapAuthoring();

app.Run();
return 0;
