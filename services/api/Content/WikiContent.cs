namespace DevWiki.Api.Content;

public sealed record StackOption(string Key, string Label, string Category);

public sealed record TopicSummary(string Slug, string StackKey, string Title, string Summary, int ReadTimeMinutes);

public sealed record LessonSection(string Heading, string Body, string? Code = null);

public sealed record QuizOption(string Id, string Text);

public sealed record QuizQuestion(
    string Prompt,
    string Context,
    IReadOnlyList<QuizOption> Options,
    string CorrectOptionId,
    string Explanation);

public sealed record PracticeExercise(
    string Title,
    string Prompt,
    string StarterCode,
    string Reflection,
    string Hint);

public sealed record WikiTopic(
    string Slug,
    string StackKey,
    string Title,
    string Summary,
    int ReadTimeMinutes,
    IReadOnlyList<LessonSection> Sections,
    QuizQuestion Quiz,
    PracticeExercise Exercise);

public static class StackCatalog
{
    public static IReadOnlyList<StackOption> All { get; } =
    [
        new("csharp-dotnet", "C# / .NET", "backend"),
        new("react-typescript", "React / TypeScript", "web"),
        new("redux", "Redux", "state"),
        new("dapper", "Dapper", "data"),
        new("sqlite", "SQLite", "database"),
        new("postgresql", "PostgreSQL", "database"),
        new("react-native", "React Native", "mobile")
    ];
}

public static class SeedTopics
{
    public static WikiTopic ProgramEntryPoint { get; } = new(
        "program-entry-point",
        "csharp-dotnet",
        "What belongs in Program.cs?",
        "Program.cs is the composition root of a small ASP.NET Core app: it configures services, builds the app, and connects middleware and endpoints.",
        5,
        [
            new("The app’s starting point", "Program.cs runs once when the service starts. Keep startup decisions visible here, while moving feature behavior into focused endpoints and services.", "var builder = WebApplication.CreateBuilder(args);\nbuilder.Services.AddProblemDetails();\n\nvar app = builder.Build();\napp.MapGet(\"/health\", () => Results.Ok(new { status = \"ok\" }));\napp.Run();"),
            new("Services and middleware", "Register dependencies on builder.Services before calling Build. Add middleware after Build in the order each request should pass through it.", "builder.Services.AddSingleton<IClock, SystemClock>();\n\nvar app = builder.Build();\napp.UseExceptionHandler();\napp.MapGet(\"/\", () => \"ready\");"),
            new("Keep the boundary understandable", "A small Program.cs is easy to scan. As the app grows, extract registration or endpoint mapping into named extension methods with clear ownership.")
        ],
        new(
            "Where should application services be registered in a minimal ASP.NET Core app?",
            "var builder = WebApplication.CreateBuilder(args);\n// register services here\nvar app = builder.Build();",
            [new("a", "On builder.Services before Build"), new("b", "On app after Run"), new("c", "Inside every endpoint handler")],
            "a",
            "The builder collects service registrations before the application is built. Endpoint handlers should consume dependencies, not repeatedly configure the container."),
        new(
            "Add a health endpoint",
            "Add a GET /health endpoint that returns a simple status response. Then describe where it sits in the startup flow.",
            "var app = builder.Build();\n\n// Add the health endpoint here\n\napp.Run();",
            "You used Program.cs to compose the endpoint into the running app without mixing startup setup into a feature service.",
            "Map the route after Build and before Run: app.MapGet(\"/health\", () => Results.Ok(new { status = \"ok\" }));")
    );
}
