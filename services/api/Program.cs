using DevWiki.Api.Content;
using DevWiki.Api.Data;

var builder = WebApplication.CreateBuilder(args);
var port = Environment.GetEnvironmentVariable("PORT") ?? "5110";
builder.WebHost.UseUrls($"http://localhost:{port}");

builder.Services.AddCors(options => options.AddDefaultPolicy(policy =>
    policy.WithOrigins("http://localhost:5173")
        .AllowAnyHeader()
        .AllowAnyMethod()));

var databaseDirectory = Path.Combine(builder.Environment.ContentRootPath, ".data");
Directory.CreateDirectory(databaseDirectory);
var databasePath = Path.Combine(databaseDirectory, "dev-wiki.db");
var connectionString = builder.Configuration.GetConnectionString("WikiDatabase")
    ?? $"Data Source={databasePath}";
builder.Services.AddSingleton<IWikiContentRepository>(_ => new WikiContentRepository(connectionString));

var app = builder.Build();
app.UseCors();

var repository = app.Services.GetRequiredService<IWikiContentRepository>();
await repository.InitializeAsync();

app.MapGet("/health", () => Results.Ok(new { status = "ok", service = "dev-wiki-api" }));
app.MapGet("/api/v1/stacks", () => Results.Ok(StackCatalog.All));
app.MapGet("/api/v1/topics", async (string? stack, CancellationToken cancellationToken) =>
    Results.Ok(await repository.GetTopicsAsync(stack, cancellationToken)));
app.MapGet("/api/v1/topics/{slug}", async (string slug, CancellationToken cancellationToken) =>
{
    var topic = await repository.GetTopicAsync(slug, cancellationToken);
    return topic is null ? Results.NotFound(new { message = "Learning topic not found." }) : Results.Ok(topic);
});

app.Run();
