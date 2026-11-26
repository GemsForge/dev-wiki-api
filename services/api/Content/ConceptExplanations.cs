namespace DevWiki.Api.Content;

/// <summary>How one stack differs from the general idea of a concept.</summary>
public sealed record ConceptStackDifference(string StackKey, string Note);

/// <summary>The optional "go deeper" layer: trade-offs and what changes between stacks.</summary>
public sealed record ConceptDeeperLayer(
    IReadOnlyList<string> TradeOffs,
    IReadOnlyList<ConceptStackDifference> StackDifferences);

/// <summary>The plain explanation, scenario, and deeper layer for a concept, written once for every stack.</summary>
public sealed record ConceptExplanation(string PlainExplanation, string Scenario, ConceptDeeperLayer GoDeeper);

public static class SeedConceptExplanations
{
    public static IReadOnlyDictionary<string, ConceptExplanation> ById { get; } = new Dictionary<string, ConceptExplanation>
    {
        ["http-request"] = new(
            "A request is a message a client sends to ask for something. It names an action (the method, such as GET or POST), a target (the path), and can carry extra details in headers and a body.",
            "When you open the habit tracker, your browser sends GET /habits/today to ask for today's habits.",
            new(
                [
                    "Putting data in the path or query string makes it easy to link to, but it ends up in logs and browser history; a body keeps it out of the URL.",
                    "Strict validation rejects bad input early but needs clear error messages so clients know what to fix."
                ],
                [
                    new("csharp-dotnet", "ASP.NET Core binds route values, query strings, and JSON bodies to handler parameters for you."),
                    new("swift", "Vapor exposes the request as a `Request` value; you decode the body with `req.content.decode`."),
                    new("react-typescript", "On the client side, `fetch` builds the request: method, headers, and a JSON body.")
                ])),
        ["entry-point"] = new(
            "The entry point is where an application starts. It gathers the pieces the app needs, connects them, and then starts listening for work.",
            "Before the habit tracker can answer anything, its entry point registers the database, connects the routes, and starts the server.",
            new(
                [
                    "Keeping all setup in one file is easy to read at first but grows crowded; extension methods or modules keep it short.",
                    "Configuration read at startup is fast to use but needs a restart to change."
                ],
                [
                    new("csharp-dotnet", "`Program.cs` builds a `WebApplication`, registers services, maps endpoints, and calls `Run`."),
                    new("swift", "Vapor's `entrypoint.swift` creates an `Application`, configures routes, and calls `execute`."),
                    new("react-typescript", "`main.tsx` mounts the root component into the page instead of starting a server.")
                ])),
        ["endpoints"] = new(
            "An endpoint connects a method and a path to the code that handles it. Routing is how the application picks the right endpoint for each request.",
            "The habit tracker routes GET /habits/today to the code that lists today's habits, and POST /habits to the code that adds one.",
            new(
                [
                    "Small handler functions are quick to write; controllers group related routes and shared filters but add ceremony.",
                    "Nested paths read clearly but tie the API shape to the data shape."
                ],
                [
                    new("csharp-dotnet", "Minimal APIs use `app.MapGet`; MVC uses controller classes with `[HttpGet]` attributes. Both reach the same logic."),
                    new("swift", "Vapor registers routes with `app.get(\"habits\", \"today\")` or groups them in a `RouteCollection`."),
                    new("react-typescript", "Client routers such as React Router map URLs to screens, not to server handlers.")
                ])),
        ["application-logic"] = new(
            "Application logic is the set of rules for a feature: what is allowed, what changes, and what the answer should be. It should not care whether the request came over HTTP or where the data is stored.",
            "Marking a habit done checks that the habit exists and isn't already done today before saving anything.",
            new(
                [
                    "Putting rules directly in the handler is fast for small features; a separate service is easier to test and reuse once rules grow.",
                    "Some answers need no storage at all, so logic can respond directly without reaching the data layer."
                ],
                [
                    new("csharp-dotnet", "Logic usually lives in a service class registered with dependency injection."),
                    new("swift", "Logic often lives in a service or extension on the model, called from the route closure."),
                    new("redux", "On the client, reducers and thunks hold the rules for how state changes.")
                ])),
        ["data-models"] = new(
            "A data model describes the information your application keeps, such as which fields a habit has and what kind of value each field holds.",
            "A habit entry has an ID, a habit name, a date, and whether it was completed.",
            new(
                [
                    "One model shared by the database and the API is simple, but changing either side then breaks the other.",
                    "Required fields catch mistakes early but make migrations harder."
                ],
                [
                    new("csharp-dotnet", "Models are usually records or classes; Dapper maps query columns onto their properties."),
                    new("swift", "Models conform to `Codable` (and `Content` in Vapor) so they convert to and from JSON."),
                    new("react-typescript", "TypeScript interfaces describe the shape the client expects from the API.")
                ])),
        ["dtos"] = new(
            "A response is what the application sends back: a status code that says how it went, and a body shaped for whoever asked. A DTO (data transfer object) is the shape of that body.",
            "The habit list returns 200 OK with each habit's name and whether it's done today, and nothing about internal database columns.",
            new(
                [
                    "Returning stored models directly saves code but leaks internal fields and couples clients to the database.",
                    "Separate request and response types add files but make the API contract explicit."
                ],
                [
                    new("csharp-dotnet", "Return `Results.Ok(dto)` or `Results.NotFound()`; records make DTOs short."),
                    new("swift", "Return a `Content` struct; Vapor encodes it as JSON with a 200 status by default."),
                    new("react-typescript", "The client reads `response.status` and parses the JSON body into a typed object.")
                ])),
        ["data-access"] = new(
            "Data access is the part of the application that reads and writes stored information. Keeping it behind a clear boundary means the rest of the app doesn't need to know how the database works.",
            "When today's view opens, a repository queries today's habit entries and hands them back as models.",
            new(
                [
                    "Hand-written SQL (as with Dapper) is explicit and fast; an ORM writes queries for you but hides what runs.",
                    "Always pass values as parameters, never by joining strings, so user input can't change the query."
                ],
                [
                    new("dapper", "Dapper runs your SQL and maps result rows onto C# types."),
                    new("sqlite", "SQLite stores the whole database in one file, which makes local development simple."),
                    new("swift", "Vapor apps often use Fluent, an ORM that builds queries from Swift code.")
                ])),
        ["testing"] = new(
            "Testing checks that the application behaves the way you expect, including when things go wrong. A good test describes what a user would observe.",
            "A test checks that the today endpoint returns only today's entries, and an empty list when nothing was done.",
            new(
                [
                    "Unit tests are fast and narrow; integration tests are slower but prove the pieces work together.",
                    "Tests that check exact internal calls break when you refactor; tests that check outcomes keep working."
                ],
                [
                    new("csharp-dotnet", "xUnit tests can call endpoint methods directly or start the app in memory."),
                    new("swift", "XCTVapor sends test requests to an in-memory application."),
                    new("react-typescript", "Vitest and Testing Library check what appears on screen.")
                ]))
    };
}
