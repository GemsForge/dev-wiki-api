namespace DevWiki.Api.Content;

public sealed record StackOption(string Key, string Label, string Category);

public sealed record TopicSummary(string Slug, string StackKey, string Title, string Summary, int ReadTimeMinutes);

public sealed record LessonSection(string Heading, string Body, string? Code = null, bool Copyable = true);

public sealed record QuizOption(string Id, string Text);

public sealed record QuizQuestion(
    string Prompt,
    string Context,
    IReadOnlyList<QuizOption> Options,
    string CorrectOptionId,
    string Explanation);

public sealed record LessonContext(string? FileName = null, string? Label = null, string? Heading = null,
    string? TopLabel = null, string? Language = null, string? Icon = null, string? Description = null,
    string? PracticeFileName = null,
    string? LessonHeading = null);

public sealed record PracticeExercise(
    string Title,
    string Prompt,
    string StarterCode,
    string Reflection,
    string Hint,
    string? AnswerKey = null,
    IReadOnlyList<string>? AnswerKeyItems = null);

public sealed record WikiTopic(
    string Slug,
    string StackKey,
    string Title,
    string Summary,
    int ReadTimeMinutes,
    IReadOnlyList<LessonSection> Sections,
    QuizQuestion Quiz,
    PracticeExercise Exercise,
    IReadOnlyList<QuizQuestion>? QuizQuestions = null,
    LessonContext? Context = null);

public sealed record WikiConceptSummary(
    string Id,
    string Title,
    string Summary,
    string Category,
    int Order,
    IReadOnlyList<string> StackKeys,
    bool HasExamples,
    IReadOnlyList<ConceptGuideAvailability>? GuideAvailability = null);

public sealed record ConceptGuideAvailability(string StackKey, string Status, string? TopicSlug = null);

public sealed record ConceptExample(
    string Id,
    IReadOnlyList<string> StackKeys,
    string Language,
    string Scenario,
    string Caption,
    string Code);

public sealed record ConceptSection(
    string Heading,
    string Explanation,
    string? Scenario = null);

public sealed record WikiConcept(
    int SchemaVersion,
    string Id,
    string Title,
    string Summary,
    string Category,
    int Order,
    int ReadTimeMinutes,
    IReadOnlyList<ConceptSection> Sections,
    IReadOnlyList<ConceptExample> Examples,
    IReadOnlyList<string> RelatedConcepts,
    IReadOnlyList<ConceptGuideAvailability>? GuideAvailability = null);

public sealed class UnsupportedContentVersionException(string conceptId, int version)
    : Exception($"Concept '{conceptId}' uses unsupported content schema version {version}.");

public static class StackCatalog
{
    public static IReadOnlyList<StackOption> All { get; } =
    [
        new("csharp-dotnet", "C# / .NET", "backend"),
        new("swift", "Swift", "backend"),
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
    public static WikiTopic SwiftApiEntryPoint { get; } = new(
        "swift-api-entry-point",
        "swift",
        "Starting a Swift API",
        "A Swift API starts by configuring an application, registering routes, and running the server. Keep the entry point focused on wiring so request behavior can grow in small, testable route handlers.",
        5,
        [
            new("Configure and run the application", "In a Swift server project using Vapor, the executable entry point loads configuration, creates the application, configures it, and starts serving requests.", "import Vapor\n\nvar env = try Environment.detect()\ntry LoggingSystem.bootstrap(from: &env)\nlet app = try await Application.make(env)\ndefer { app.shutdown() }\n\ntry configure(app)\ntry await app.execute()"),
            new("Register routes at the boundary", "Route registration connects an HTTP method and path to a handler. Keep handlers small and move domain work into services as the API grows.", "app.get(\"health\") { _ async throws -> [String: String] in\n    [\"status\": \"ok\"]\n}"),
            new("Keep startup predictable", "Load environment-specific settings at startup and make dependencies explicit. This keeps the API easier to run locally and easier to exercise in tests.")
        ],
        new(
            "Where should a Swift API's health route be registered?",
            "let app = try await Application.make(env)\ntry configure(app)\ntry await app.execute()",
            [new("a", "During route configuration, before the app executes"), new("b", "After app.execute returns"), new("c", "Inside every request handler")],
            "a",
            "Routes must be registered before the server starts accepting requests. Keeping registration in configuration also makes the startup flow clear."),
        new(
            "Add a health endpoint",
            "Register GET /health and return a small JSON response indicating that the service is ready.",
            "func routes(_ app: Application) throws {\n    // Register GET /health here\n}",
            "You connected a small HTTP route at startup and kept the response behavior easy to verify.",
            "Use app.get(\"health\") and return a Codable response such as [\"status\": \"ok\"].")
    );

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

public static class SeedConcepts
{
    private const int CurrentSchemaVersion = 1;

    private static IReadOnlyList<ConceptGuideAvailability> PlannedGuideAvailability { get; } =
        StackCatalog.All.Select(stack => new ConceptGuideAvailability(stack.Key, "planned")).ToArray();

    private static IReadOnlyList<ConceptGuideAvailability> EntryPointGuideAvailability { get; } =
    [
        new("csharp-dotnet", "available", "program-entry-point"),
        new("swift", "available", "swift-api-entry-point"),
        new("react-typescript", "planned"),
        new("redux", "planned"),
        new("dapper", "planned"),
        new("sqlite", "planned"),
        new("postgresql", "planned"),
        new("react-native", "planned")
    ];

    public static IReadOnlyList<WikiConcept> All { get; } =
    [
        new(CurrentSchemaVersion, "entry-point", "Entry point", "Where an application is configured and started.", "project-structure", 1, 5,
            [new("Configure the application", "The entry point assembles the pieces of an application. For a habit tracker, this is where the API registers its services and connects routes before it starts accepting requests.", "Keep startup focused on wiring; put feature behavior in routes and services.")],
            [
                new("aspnet-minimal-api", ["csharp-dotnet"], "csharp", "A habit tracker API returns today's completed entries.", "Register an endpoint after building the app and before Run.", "var builder = WebApplication.CreateBuilder(args);\nvar app = builder.Build();\n\napp.MapGet(\"/habits/today\", () => Results.Ok(new { completed = 2 }));\n\napp.Run();"),
                new("vapor-api", ["swift"], "swift", "A habit tracker API returns today's completed entries.", "Configure routes before executing the server.", "import Vapor\n\nvar env = try Environment.detect()\nlet app = try await Application.make(env)\ndefer { app.shutdown() }\n\napp.get(\"habits\", \"today\") { _ async throws -> [String: Int] in\n    [\"completed\": 2]\n}\n\ntry await app.execute()")
            ], ["endpoints", "testing"], EntryPointGuideAvailability),
        new(CurrentSchemaVersion, "endpoints", "Endpoints", "Connect an HTTP method and path to behavior in your application.", "api", 2, 4,
            [new("Give each route a clear job", "A habit tracker might expose GET /habits/today to retrieve today's entries. The endpoint translates the request into application work and shapes the response.", "An endpoint should make the request and response boundary easy to see.")], [], ["entry-point", "data-models"], PlannedGuideAvailability),
        new(CurrentSchemaVersion, "data-models", "Data models", "Represent the information your application stores and works with.", "data", 3, 4,
            [new("Model the real thing", "A habit entry might have an ID, habit name, completion date, and a completed flag. A clear model makes stored data easier to validate and use.", "Keep persistence-specific details separate when they do not belong to the domain.")], [], ["dtos", "data-access"], PlannedGuideAvailability),
        new(CurrentSchemaVersion, "dtos", "DTOs", "Shape the information that crosses an API boundary.", "api", 4, 4,
            [new("Return only what the screen needs", "A habit list response can include a display name and today's completion state without exposing internal database columns.", "Use request and response types to make the API contract explicit.")], [], ["data-models", "endpoints"], PlannedGuideAvailability),
        new(CurrentSchemaVersion, "data-access", "Data access", "Read and write application data through a clearly owned persistence boundary.", "data", 5, 5,
            [new("Keep storage work at the boundary", "When the habit tracker opens today's view, a repository can query today's entries and return them to the application. The screen does not need to know how SQL is written.", "Keep queries parameterized and make the storage dependency explicit.")], [], ["data-models", "testing"], PlannedGuideAvailability),
        new(CurrentSchemaVersion, "testing", "Testing", "Check that application behavior works for expected inputs and important failure cases.", "quality", 6, 4,
            [new("Test the behavior a learner depends on", "A habit tracker test can verify that today's endpoint returns only today's entries, including when no habits have been completed.", "Tests are easier to trust when they describe observable behavior.")], [], ["endpoints", "data-access"], PlannedGuideAvailability)
    ];
}
