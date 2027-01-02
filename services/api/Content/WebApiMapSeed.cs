namespace DevWiki.Api.Content;

/// <summary>
/// Decks and checks for the web API map's parts beyond the entry point, so every part has
/// something to study on day one. The entry-point deck and checks live with their schemas.
/// </summary>
public static class WebApiMapSeed
{
    private const int DeckVersion = SeedConceptDecks.CurrentSchemaVersion;
    private const int CheckVersion = SeedConceptChecks.CurrentSchemaVersion;

    public static IReadOnlyList<ConceptDeck> Decks { get; } =
    [
        new(DeckVersion, "http-request",
        [
            new("http-request-parts", 1, CardRarities.Common,
                "What are the parts of an HTTP request?",
                "A method (what to do), a path (what it's about), headers (extra details), and sometimes a body (the data).",
                ["Method", "Path", "Headers", "Body"],
                [
                    new("csharp-dotnet", "`HttpContext.Request` in a handler", "Program.cs"),
                    new("swift", "The `req: Request` parameter of a route closure", "routes.swift"),
                    new("react-typescript", "The options passed to `fetch(url, { method, headers, body })`", "api.ts")
                ]),
            new("http-request-get-vs-post", 2, CardRarities.Common,
                "When should a request use GET instead of POST?",
                "GET only reads and can be repeated safely. POST sends data that creates or changes something.",
                ["Reading? Use GET", "Changing? Use POST"],
                [
                    new("csharp-dotnet", "`app.MapGet` versus `app.MapPost`", "Program.cs"),
                    new("swift", "`app.get` versus `app.post`", "routes.swift")
                ]),
            new("http-request-untrusted", 3, CardRarities.Rare,
                "Why can't an application trust what arrives in a request?",
                "Anyone can send any request. Values must be checked before they are used, whatever the client is supposed to send.",
                ["Request arrives", "Validate the values", "Reject or continue"],
                [
                    new("csharp-dotnet", "Validation on the bound request type", "CreateHabitRequest.cs"),
                    new("swift", "`try CreateHabit.validate(content: req)`", "HabitController.swift")
                ])
        ]),
        new(DeckVersion, "endpoints",
        [
            new("endpoints-what-routing-does", 1, CardRarities.Common,
                "What does routing do?",
                "It looks at the method and path of a request and picks the handler that should answer it.",
                ["Read method and path", "Find a matching route", "Run its handler"],
                [
                    new("csharp-dotnet", "`app.MapGet(\"/habits/today\", …)`", "Program.cs"),
                    new("swift", "`app.get(\"habits\", \"today\") { … }`", "routes.swift")
                ]),
            new("endpoints-route-parameters", 2, CardRarities.Rare,
                "How does a handler get the ID in /habits/7?",
                "The route names a parameter, such as {id}, and the framework passes the matching part of the path to the handler.",
                ["Route declares {id}", "Path supplies 7", "Handler receives id = 7"],
                [
                    new("csharp-dotnet", "`app.MapGet(\"/habits/{id:int}\", (int id) => …)`", "Program.cs"),
                    new("swift", "`req.parameters.get(\"id\", as: Int.self)`", "routes.swift")
                ]),
            new("endpoints-unknown-route", 3, CardRarities.Common,
                "What happens when no route matches a request?",
                "The application answers 404 Not Found without running any of your handlers.",
                ["No route matches", "Framework returns 404"],
                [
                    new("csharp-dotnet", "Handled by ASP.NET Core routing; no code needed", "Program.cs"),
                    new("swift", "Vapor's default `Abort(.notFound)` response", "routes.swift")
                ])
        ]),
        new(DeckVersion, "application-logic",
        [
            new("application-logic-where-rules-live", 1, CardRarities.Common,
                "Where should the rules of a feature live?",
                "In the application logic, not in the route or the query, so each rule is written once.",
                ["Handler receives request", "Logic applies rules", "Handler returns the result"],
                [
                    new("csharp-dotnet", "A `HabitService` class registered with dependency injection", "HabitService.cs"),
                    new("swift", "A `HabitService` struct called from the route", "HabitService.swift")
                ]),
            new("application-logic-no-http", 2, CardRarities.Rare,
                "Why keep logic free of HTTP details?",
                "Logic that takes plain values can be tested directly and reused from another endpoint, a job, or a different app.",
                ["Handler unpacks the request", "Logic works on plain values", "Handler packs the response"],
                [
                    new("csharp-dotnet", "`service.CompleteAsync(habitId, today)` instead of passing `HttpContext`", "HabitService.cs"),
                    new("swift", "`service.complete(habitID:on:)` instead of passing `Request`", "HabitService.swift")
                ]),
            new("application-logic-skip-storage", 3, CardRarities.Epic,
                "Does every request need to reach the database?",
                "No. Some answers come straight from the logic, such as a validation error or a value worked out from the input.",
                ["Logic checks input", "Answer without storage", "Return the response"],
                [
                    new("csharp-dotnet", "`return Results.ValidationProblem(errors)` before any query", "HabitEndpoints.cs"),
                    new("swift", "`throw Abort(.badRequest)` before any query", "HabitController.swift")
                ])
        ]),
        new(DeckVersion, "data-access",
        [
            new("data-access-repository", 1, CardRarities.Common,
                "What does a repository do?",
                "It owns the queries for one kind of data and returns plain models, so the rest of the app never writes SQL.",
                ["Logic asks the repository", "Repository runs the query", "Models come back"],
                [
                    new("dapper", "`connection.QueryAsync<Habit>(sql, parameters)`", "HabitRepository.cs"),
                    new("swift", "`Habit.query(on: req.db).all()` with Fluent", "HabitRepository.swift")
                ]),
            new("data-access-parameters", 2, CardRarities.Rare,
                "Why pass values to a query as parameters?",
                "Parameters keep data separate from the SQL, so input can never change what the query does.",
                ["Write SQL with placeholders", "Pass values separately", "Database fills them in safely"],
                [
                    new("dapper", "`WHERE Id = @Id` with `new { Id = id }`", "HabitRepository.cs"),
                    new("sqlite", "`?` or `@name` placeholders in the statement", "schema.sql")
                ]),
            new("data-access-one-connection-string", 3, CardRarities.Common,
                "Where should the database location be configured?",
                "Once, at startup, from configuration, so tests and each environment can point at their own database.",
                ["Read configuration", "Register the repository", "Repository opens connections"],
                [
                    new("csharp-dotnet", "`builder.Configuration.GetConnectionString(\"WikiDatabase\")`", "Program.cs"),
                    new("swift", "`app.databases.use(.sqlite(.file(path)), as: .sqlite)`", "configure.swift")
                ])
        ]),
        new(DeckVersion, "dtos",
        [
            new("dtos-status-code", 1, CardRarities.Common,
                "What does a response's status code tell the client?",
                "How the request went: 2xx worked, 4xx means the client should change something, 5xx means the server failed.",
                ["Handler finishes", "Choose a status", "Client reads it first"],
                [
                    new("csharp-dotnet", "`Results.Ok(...)`, `Results.NotFound()`", "HabitEndpoints.cs"),
                    new("swift", "`throw Abort(.notFound)` or return a value for 200", "routes.swift")
                ]),
            new("dtos-why-not-the-model", 2, CardRarities.Rare,
                "Why return a response type instead of the stored model?",
                "The response type holds only what the client needs, so internal fields stay private and the database can change freely.",
                ["Load the model", "Copy what the client needs", "Return the response type"],
                [
                    new("csharp-dotnet", "`record HabitResponse(string Name, bool DoneToday)`", "HabitResponse.cs"),
                    new("swift", "`struct HabitResponse: Content`", "HabitResponse.swift")
                ]),
            new("dtos-json", 3, CardRarities.Common,
                "How does a response object become JSON?",
                "The framework serializes it: each property becomes a JSON field, usually in camelCase.",
                ["Return an object", "Framework serializes", "Client parses JSON"],
                [
                    new("csharp-dotnet", "System.Text.Json with web defaults", "Program.cs"),
                    new("swift", "`Content` conformance encodes with `JSONEncoder`", "HabitResponse.swift"),
                    new("react-typescript", "`await response.json()`", "api.ts")
                ])
        ])
    ];

    public static IReadOnlyList<ConceptCheckSet> Checks { get; } =
    [
        new(CheckVersion, "http-request",
        [
            new PlaceItCheck("http-request-place-method", "Where does this belong?",
                "Decide whether the client is asking to read or to change something.", "web-api",
                [
                    new("request", true, "The method (GET, POST, and so on) is part of the request the client sends."),
                    new("routing", false, "Routing reads the method to pick a handler, but the client chose it in the request."),
                    new("logic", false, "Logic acts on the request after the method has already been chosen."),
                    new("response", false, "The response answers the request; it doesn't decide what was asked.")
                ])
        ]),
        new(CheckVersion, "endpoints",
        [
            new PlaceItCheck("endpoints-place-path", "Where does this belong?",
                "Send GET /habits/7 to the code that loads one habit.", "web-api",
                [
                    new("routing", true, "Routing matches the method and path and passes 7 to the handler."),
                    new("entry-point", false, "The entry point connects routes at startup but doesn't handle each request."),
                    new("logic", false, "Logic loads the habit once routing has picked the handler."),
                    new("data", false, "The data layer runs the query; it doesn't decide which code answers the request.")
                ]),
            new MatchCheck("endpoints-match-files", "Match each file to the job it does.",
                [
                    new("habit-endpoints-cs", "csharp-dotnet", "HabitEndpoints.cs"),
                    new("routes-swift", "swift", "routes.swift"),
                    new("habit-repository-cs", "csharp-dotnet", "HabitRepository.cs")
                ],
                [
                    new("connect-routes", "Connects methods and paths to handlers", "routing"),
                    new("run-queries", "Runs queries against stored data", "data")
                ],
                [
                    new("habit-endpoints-cs", "connect-routes", "HabitEndpoints.cs maps each habit route to its handler."),
                    new("routes-swift", "connect-routes", "routes.swift registers Vapor routes for the app."),
                    new("habit-repository-cs", "run-queries", "A repository owns queries; routes call it through the logic.")
                ])
        ]),
        new(CheckVersion, "application-logic",
        [
            new PlaceItCheck("application-logic-place-rule", "Where does this belong?",
                "Refuse to mark a habit done twice on the same day.", "web-api",
                [
                    new("logic", true, "This is a rule of the feature, so it belongs in the logic."),
                    new("routing", false, "Routing picks the handler; it shouldn't know the rules of habits."),
                    new("data", false, "The data layer stores the result; putting the rule there hides it from tests and other callers."),
                    new("request", false, "The client can't be trusted to enforce rules.")
                ])
        ]),
        new(CheckVersion, "data-access",
        [
            new PlaceItCheck("data-access-place-query", "Where does this belong?",
                "Load today's habit entries from the database.", "web-api",
                [
                    new("data", true, "Reading stored data is the data layer's job."),
                    new("logic", false, "Logic asks for today's entries but leaves the query to the data layer."),
                    new("routing", false, "Routing shouldn't know how data is stored."),
                    new("response", false, "The response shapes data that has already been loaded.")
                ]),
            new MatchCheck("data-access-match-files", "Match each file to the job it does.",
                [
                    new("habit-repository-cs", "dapper", "HabitRepository.cs"),
                    new("habit-repository-swift", "swift", "HabitRepository.swift"),
                    new("habit-response-cs", "csharp-dotnet", "HabitResponse.cs")
                ],
                [
                    new("query-storage", "Reads and writes stored data", "data"),
                    new("shape-response", "Shapes what the client receives", "response")
                ],
                [
                    new("habit-repository-cs", "query-storage", "The Dapper repository runs parameterized SQL and returns models."),
                    new("habit-repository-swift", "query-storage", "The Swift repository wraps Fluent queries the same way."),
                    new("habit-response-cs", "shape-response", "A response type shapes output; it never queries storage.")
                ])
        ]),
        new(CheckVersion, "dtos",
        [
            new PlaceItCheck("dtos-place-not-found", "Where does this belong?",
                "Tell the client that habit 7 doesn't exist.", "web-api",
                [
                    new("response", true, "A 404 Not Found status in the response is how the client learns the habit is missing."),
                    new("data", false, "The data layer reports that nothing was found; it doesn't talk to the client."),
                    new("logic", false, "Logic decides the habit is missing, then the response communicates it."),
                    new("request", false, "The request asked for habit 7; it can't carry the answer.")
                ])
        ])
    ];
}
