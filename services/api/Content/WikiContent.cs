namespace DevWiki.Api.Content;

public sealed record StackOption(string Key, string Label, string Category);

public sealed record TopicSummary(string Slug, string StackKey, string Title, string Summary, int ReadTimeMinutes);

public sealed record LessonSection(string Heading, string Body, string? Code = null, bool Copyable = true);

public sealed record QuizOption(string Id, string Text, string? Explanation = null);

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
    IReadOnlyList<ConceptGuideAvailability>? GuideAvailability = null,
    string? PlainExplanation = null,
    ConceptDeeperLayer? GoDeeper = null,
    string? Scenario = null,
    ConceptDeck? Deck = null,
    IReadOnlyList<ConceptCheck>? Checks = null);

public sealed class UnsupportedContentVersionException : Exception
{
    public UnsupportedContentVersionException(string conceptId, int version)
        : this("Concept", conceptId, version) { }

    public UnsupportedContentVersionException(string contentKind, string id, int version)
        : base($"{contentKind} '{id}' uses unsupported content schema version {version}.") { }
}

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
            "How can you verify the health route is registered before the server starts accepting requests?",
            "Use app.get(\"health\") and return a Codable response such as [\"status\": \"ok\"].")
    );

    private static IReadOnlyList<QuizQuestion> ProgramEntryPointQuestions { get; } =
    [
        new("Where should application services be registered in a minimal ASP.NET Core app?", "var builder = WebApplication.CreateBuilder(args);\nbuilder.Services.AddScoped<IHabitRepository, SqliteHabitRepository>();\nvar app = builder.Build();", [
            new("a", "On builder.Services before Build", "Build creates the app with the registered dependencies."),
            new("b", "On the app after Build", "The app has already been built; register services on the builder before Build."),
            new("c", "Inside each request handler", "Handlers use dependencies, but repeating registration there is too late and duplicates setup.")
        ], "a", "Register dependencies on the builder before Build so the application can create them when a request needs them."),
        new("Why is UseExceptionHandler registered before UseHttpsRedirection?", "var app = builder.Build();\napp.UseExceptionHandler();\napp.UseHttpsRedirection();", [
            new("a", "HTTPS redirection must wrap the exception handler", "Middleware runs in registration order for incoming requests, so this would put the exception handler outside the redirect."),
            new("b", "The exception handler should wrap later middleware", "Earlier middleware can handle errors raised farther along the request pipeline."),
            new("c", "Middleware order only changes application startup", "Order controls how requests travel through the pipeline, not only how the app starts.")
        ], "b", "Register the exception handler first so it can catch failures from middleware and endpoints registered after it."),
        new("What supplies the id argument in this MapGet handler?", "app.MapGet(\"/habits/{id:int}\", (int id) => Results.Ok(new { id }));", [
            new("a", "A query-string value with the same name", "Query values are separate from this route template; the handler argument is matched to the route segment."),
            new("b", "A value read from the JSON request body", "This GET route has no request body binding; the id comes from the path template."),
            new("c", "The matching {id:int} route segment", "ASP.NET Core binds the id argument from the matching integer route segment.")
        ], "c", "The {id:int} segment in the route template binds to the handler's id argument.")
    ];

    public static WikiTopic ProgramEntryPoint { get; } = new(
        "program-entry-point",
        "csharp-dotnet",
        "What belongs in Program.cs?",
        "Program.cs starts the service and connects its registrations, request pipeline, and routes. The guide follows the order the application uses when it starts.",
        8,
        [
            new("Startup: create, build, and run", "CreateBuilder reads command-line arguments and prepares configuration and the service collection. Build creates the configured web application. Run starts the server and keeps the process serving requests until it shuts down.", "var builder = WebApplication.CreateBuilder(args);\nvar app = builder.Build();\napp.Run();"),
            new("Service registration before Build", "Register dependencies on builder.Services before Build so the container is ready when the app is created. Singleton uses one instance, scoped uses one per request, and transient creates one each time it is requested.", "var builder = WebApplication.CreateBuilder(args);\nbuilder.Services.AddProblemDetails();\nbuilder.Services.AddScoped<IHabitRepository, SqliteHabitRepository>();\nbuilder.Services.AddTransient<IHabitNameValidator, HabitNameValidator>();\nvar app = builder.Build();"),
            new("Middleware after Build", "Add middleware after Build. Requests pass through middleware in registration order, so an exception handler should come first to catch errors from later middleware and endpoints.", "var app = builder.Build();\napp.UseExceptionHandler();\napp.UseHttpsRedirection();\napp.Run();"),
            new("Map endpoints before Run", "MapGet handles reads and MapPost handles submitted data. A route parameter such as {id:int} is bound to the handler's id argument; the POST body can bind to a request object. Return Results.Ok for a found response and Results.NotFound when the item is absent. As routes grow, move them into a named extension method such as MapHabitEndpoints.", "var app = builder.Build();\napp.MapHabitEndpoints();\napp.Run();\n\npublic static class HabitEndpointMappings\n{\n    public static IEndpointRouteBuilder MapHabitEndpoints(this IEndpointRouteBuilder app)\n    {\n        app.MapGet(\"/habits/{id:int}\", (int id) => id == 7\n            ? Results.Ok(new { id, name = \"Read\" })\n            : Results.NotFound());\n        app.MapPost(\"/habits\", (CreateHabit request) => Results.Ok(request));\n        return app;\n    }\n}")
        ],
        ProgramEntryPointQuestions[0],
        new("Add a health endpoint", "Add a GET /health endpoint that returns a simple status response, then explain why the route is mapped between Build and Run.", "var app = builder.Build();\n\n// Add the health endpoint here\n\napp.Run();", "Why does the health route go after Build and before Run?", "Routes are mapped on app between Build and Run. Think about when app exists and when the server begins accepting requests.", AnswerKeyItems: [
            "Map the route after Build and before Run.",
            "Return Results.Ok with a status value.",
            "Keep service logic out of Program.cs.",
            "Explain why the order matters."
        ]),
        ProgramEntryPointQuestions,
        new(FileName: "Program.cs", Label: "ASP.NET Core · C#", Heading: "Start with the entry point", TopLabel: "C# / .NET API BASICS", Language: "C#", PracticeFileName: "Program.cs", LessonHeading: "What belongs in Program.cs?"));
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

    /// <summary>Fills in explanation fields a stored concept is missing, without touching anything it already has.</summary>
    public static WikiConcept WithExplanation(WikiConcept concept)
    {
        if (!SeedConceptExplanations.ById.TryGetValue(concept.Id, out var explanation)) return concept;
        return concept with
        {
            PlainExplanation = concept.PlainExplanation ?? explanation.PlainExplanation,
            Scenario = concept.Scenario ?? explanation.Scenario,
            GoDeeper = concept.GoDeeper ?? explanation.GoDeeper
        };
    }

    /// <summary>Gives a stored concept without code the seeded examples. A concept that has its own examples keeps them.</summary>
    public static WikiConcept WithExamples(WikiConcept concept) =>
        concept.Examples.Count == 0 && SeedConceptExamples.ById.TryGetValue(concept.Id, out var examples)
            ? concept with { Examples = examples }
            : concept;

    private static IReadOnlyList<WikiConcept> BaseConcepts { get; } =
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
            [new("Test the behavior a learner depends on", "A habit tracker test can verify that today's endpoint returns only today's entries, including when no habits have been completed.", "Tests are easier to trust when they describe observable behavior.")], [], ["endpoints", "data-access"], PlannedGuideAvailability),
        new(CurrentSchemaVersion, "http-request", "HTTP request", "What a client sends to ask an application for something.", "api", 7, 3,
            [new("Read the request before the code", "When the habit tracker opens, the browser sends GET /habits/today. The method says what kind of action it is, the path says what it is about, and headers or a body carry the rest.", "Every stack reads the same request; only the code that receives it changes.")], [], ["endpoints", "entry-point"], PlannedGuideAvailability),
        new(CurrentSchemaVersion, "application-logic", "Application logic", "The rules that decide what a feature does with a request.", "architecture", 8, 4,
            [new("Keep the rules in one place", "Marking a habit complete might check that the habit exists and that today is not already marked. Those rules belong in the logic, not in the route or the database query.", "Logic that does not depend on HTTP or storage is easier to test and reuse.")], [], ["endpoints", "data-access", "testing"], PlannedGuideAvailability)
    ];

    // Declared after BaseConcepts: static initializers run in source order.
    public static IReadOnlyList<WikiConcept> All { get; } = BaseConcepts.Select(WithExplanation).Select(WithExamples).ToArray();
}
