namespace DevWiki.Api.Content;

/// <summary>One stop in a project's request flow, such as Routing or Data.</summary>
public sealed record ProjectMapPart(
    string Id,
    string Name,
    int Order,
    string ConceptId,
    string Summary);

/// <summary>
/// A connection between two parts. <see cref="Kind"/> is "primary" for the usual path and
/// "alternative" for another route that teaches the same concept.
/// </summary>
public sealed record ProjectMapLink(
    string Id,
    string FromPartId,
    string ToPartId,
    string Kind,
    string Label,
    string? ConceptId = null);

/// <summary>A project type's system described as data: ordered parts and the links between them.</summary>
public sealed record ProjectMap(
    int SchemaVersion,
    string ProjectType,
    string Title,
    string Summary,
    IReadOnlyList<ProjectMapPart> Parts,
    IReadOnlyList<ProjectMapLink> Links,
    IReadOnlyList<ProjectMapLayer>? Layers = null);

public static class ProjectMapLinkKinds
{
    public const string Primary = "primary";
    public const string Alternative = "alternative";
}

public static class SeedProjectMaps
{
    public const int CurrentSchemaVersion = 1;

    public static ProjectMap WebApi { get; } = new(
        CurrentSchemaVersion,
        "web-api",
        "Web API",
        "How a request travels through a web API and comes back as a response.",
        [
            new("request", "Request", 1, "http-request", "A client sends a method, path, headers, and sometimes a body."),
            new("entry-point", "Entry point", 2, "entry-point", "The application is configured and started, then begins listening."),
            new("routing", "Routing", 3, "endpoints", "The method and path choose which handler runs."),
            new("logic", "Logic", 4, "application-logic", "The handler applies the rules of the feature."),
            new("data", "Data", 5, "data-access", "Stored information is read or written through a clear boundary."),
            new("response", "Response", 6, "dtos", "A status code and a shaped body go back to the client.")
        ],
        [
            new("request-to-entry", "request", "entry-point", ProjectMapLinkKinds.Primary, "Arrives at the running app"),
            new("entry-to-routing", "entry-point", "routing", ProjectMapLinkKinds.Primary, "Passes through middleware to the router"),
            new("routing-to-logic", "routing", "logic", ProjectMapLinkKinds.Primary, "Handler calls the feature logic", "endpoints"),
            new("routing-to-logic-controller", "routing", "logic", ProjectMapLinkKinds.Alternative, "Controller action calls the feature logic", "endpoints"),
            new("logic-to-data", "logic", "data", ProjectMapLinkKinds.Primary, "Reads or writes stored data"),
            new("data-to-response", "data", "response", ProjectMapLinkKinds.Primary, "Results are shaped into the response"),
            new("logic-to-response", "logic", "response", ProjectMapLinkKinds.Alternative, "Answers without touching storage", "application-logic")
        ]);

    public static IReadOnlyList<ProjectMap> All { get; } = [WebApi];
}
