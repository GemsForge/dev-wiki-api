namespace DevWiki.Api.Content;

/// <summary>A map part, in one project type, that a technology fills.</summary>
public sealed record TechnologyFill(string ProjectType, string PartId);

/// <summary>A link from one technology to another, with the reason a learner sees.</summary>
public sealed record TechnologyRelation(string TechnologyKey, string Reason);

/// <summary>
/// A node in the technology graph. <see cref="Implies"/> lists technologies that come with this one
/// (Next.js implies React); <see cref="PairsWith"/> lists common choices worth suggesting.
/// </summary>
public sealed record Technology(
    int SchemaVersion,
    string Key,
    string Label,
    string Category,
    IReadOnlyList<TechnologyFill> Fills,
    IReadOnlyList<TechnologyRelation> Implies,
    IReadOnlyList<TechnologyRelation> PairsWith);

public static class TechnologyRules
{
    /// <summary>Returns every rule the graph breaks; an empty list means it is valid.</summary>
    public static IReadOnlyList<string> Validate(IReadOnlyList<Technology> graph, IReadOnlyDictionary<string, IReadOnlySet<string>> partIdsByProjectType)
    {
        var errors = new List<string>();
        foreach (var duplicate in graph.GroupBy(technology => technology.Key).Where(group => group.Count() > 1))
            errors.Add($"Technology '{duplicate.Key}' appears more than once.");

        var keys = graph.Select(technology => technology.Key).ToHashSet();
        foreach (var technology in graph)
        {
            if (string.IsNullOrWhiteSpace(technology.Label)) errors.Add($"Technology '{technology.Key}' needs a label.");
            foreach (var fill in technology.Fills)
            {
                if (!partIdsByProjectType.TryGetValue(fill.ProjectType, out var partIds))
                    errors.Add($"Technology '{technology.Key}' fills unknown project type '{fill.ProjectType}'.");
                else if (!partIds.Contains(fill.PartId))
                    errors.Add($"Technology '{technology.Key}' fills unknown part '{fill.PartId}'.");
            }
            foreach (var (kind, relations) in new[] { ("implies", technology.Implies), ("pairs with", technology.PairsWith) })
            {
                foreach (var relation in relations)
                {
                    if (relation.TechnologyKey == technology.Key) errors.Add($"Technology '{technology.Key}' {kind} itself.");
                    else if (!keys.Contains(relation.TechnologyKey)) errors.Add($"Technology '{technology.Key}' {kind} unknown technology '{relation.TechnologyKey}'.");
                    if (string.IsNullOrWhiteSpace(relation.Reason)) errors.Add($"Technology '{technology.Key}' {kind} '{relation.TechnologyKey}' without a reason.");
                }
            }
        }
        return errors;
    }
}

public static class SeedTechnologies
{
    public const int CurrentSchemaVersion = 1;
    private const string WebApi = "web-api";

    private static TechnologyFill[] Fills(params string[] partIds) => partIds.Select(partId => new TechnologyFill(WebApi, partId)).ToArray();

    public static IReadOnlyList<Technology> All { get; } =
    [
        new(CurrentSchemaVersion, "csharp-dotnet", "C# / .NET", "backend",
            Fills("entry-point", "routing", "logic", "response"),
            [],
            [
                new("dapper", "A light way to run SQL from .NET."),
                new("sqlite", "A file-based database that needs no server for local work."),
                new("postgresql", "A common production database for .NET APIs."),
                new("react-typescript", "A common front end for .NET web APIs.")
            ]),
        new(CurrentSchemaVersion, "swift", "Swift", "backend",
            Fills("entry-point", "routing", "logic", "response"),
            [],
            [
                new("postgresql", "Vapor's Fluent ORM is most often used with PostgreSQL."),
                new("sqlite", "Fluent also supports SQLite for local work.")
            ]),
        new(CurrentSchemaVersion, "nodejs-express", "Node.js / Express", "backend",
            Fills("entry-point", "routing", "logic", "response"),
            [],
            [
                new("postgresql", "A common database for Node.js APIs."),
                new("react-typescript", "Shares one language with a React front end.")
            ]),
        new(CurrentSchemaVersion, "nextjs", "Next.js", "web",
            Fills("request", "entry-point", "routing", "response"),
            [new("react-typescript", "Next.js pages and components are React components.")],
            [new("postgresql", "A common database behind Next.js route handlers.")]),
        new(CurrentSchemaVersion, "react-typescript", "React / TypeScript", "web",
            Fills("request"),
            [],
            [
                new("redux", "Keeps shared app state in one predictable store."),
                new("nextjs", "Adds file-based routing and server rendering to React.")
            ]),
        new(CurrentSchemaVersion, "redux", "Redux", "state",
            [],
            [],
            [new("react-typescript", "Redux is most often used with React through React Redux.")]),
        new(CurrentSchemaVersion, "react-native", "React Native", "mobile",
            Fills("request"),
            [new("react-typescript", "React Native apps are built from React components.")],
            [new("redux", "Keeps shared app state in one predictable store.")]),
        new(CurrentSchemaVersion, "dapper", "Dapper", "data",
            Fills("data"),
            [new("csharp-dotnet", "Dapper is a .NET library.")],
            [
                new("sqlite", "Works with SQLite through Microsoft.Data.Sqlite."),
                new("postgresql", "Works with PostgreSQL through Npgsql.")
            ]),
        new(CurrentSchemaVersion, "sqlite", "SQLite", "database",
            Fills("data"),
            [],
            [new("dapper", "Runs plain SQL against SQLite from .NET.")]),
        new(CurrentSchemaVersion, "postgresql", "PostgreSQL", "database",
            Fills("data"),
            [],
            [new("dapper", "Runs plain SQL against PostgreSQL from .NET.")])
    ];
}
