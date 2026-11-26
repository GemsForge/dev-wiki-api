namespace DevWiki.Api.Content;

/// <summary>What a cross-cutting layer means at one part of the map.</summary>
public sealed record LayerEntry(string PartId, string WhatThisMeansHere);

/// <summary>A concern such as Security that applies across the whole system. <see cref="ColorToken"/> names a design token.</summary>
public sealed record ProjectMapLayer(string Id, string Name, string ColorToken, int Order, IReadOnlyList<LayerEntry> Entries);

/// <summary>The layers drawn beneath one project type's map.</summary>
public sealed record ProjectMapLayerSet(int SchemaVersion, string ProjectType, IReadOnlyList<ProjectMapLayer> Layers);

public static class LayerRules
{
    /// <summary>Returns every rule a layer set breaks; an empty list means it is valid.</summary>
    public static IReadOnlyList<string> Validate(ProjectMapLayerSet set, IReadOnlySet<string> knownPartIds)
    {
        var errors = new List<string>();
        foreach (var layer in set.Layers)
        {
            if (string.IsNullOrWhiteSpace(layer.Name)) errors.Add($"Layer '{layer.Id}' needs a name.");
            if (!layer.ColorToken.StartsWith("layer-", StringComparison.Ordinal))
                errors.Add($"Layer '{layer.Id}' color '{layer.ColorToken}' is not a layer design token.");
            foreach (var duplicate in layer.Entries.GroupBy(entry => entry.PartId).Where(group => group.Count() > 1))
                errors.Add($"Layer '{layer.Id}' repeats part '{duplicate.Key}'.");
            foreach (var entry in layer.Entries)
            {
                if (!knownPartIds.Contains(entry.PartId)) errors.Add($"Layer '{layer.Id}' names unknown part '{entry.PartId}'.");
                if (string.IsNullOrWhiteSpace(entry.WhatThisMeansHere)) errors.Add($"Layer '{layer.Id}' has an empty entry for '{entry.PartId}'.");
            }
        }
        return errors;
    }
}

public static class SeedProjectMapLayers
{
    public const int CurrentSchemaVersion = 1;

    public static ProjectMapLayerSet WebApi { get; } = new(CurrentSchemaVersion, "web-api",
    [
        new("security", "Security", "layer-security", 1,
        [
            new("request", "Treat everything in the request as untrusted until it is checked."),
            new("entry-point", "Turn on HTTPS, CORS rules, and authentication before any route runs."),
            new("routing", "Mark which routes need a signed-in user and which role they need."),
            new("logic", "Check that this user is allowed to do this to this item."),
            new("data", "Pass values as query parameters, never by joining strings."),
            new("response", "Send back only the fields the client needs, and no internal error details.")
        ]),
        new("modularity", "Modularity", "layer-modularity", 2,
        [
            new("request", "Describe the incoming shape with its own request type."),
            new("entry-point", "Keep startup to wiring; move each feature's setup into its own method."),
            new("routing", "Group a feature's routes together so they can move as one piece."),
            new("logic", "Keep rules free of HTTP and storage so they can be reused."),
            new("data", "Hide queries behind a repository so storage can change on its own."),
            new("response", "Shape the body with a response type, separate from the stored model.")
        ]),
        new("testing", "Testing", "layer-testing", 3,
        [
            new("request", "Send bad and missing input and check that it is rejected clearly."),
            new("entry-point", "Start the app in a test and check that it boots and serves a health check."),
            new("routing", "Check that each method and path reaches the right handler, and unknown ones return 404."),
            new("logic", "Test each rule directly with plain values, including the edge cases."),
            new("data", "Run queries against a throwaway database, not the real one."),
            new("response", "Check the status code and the exact fields in the body.")
        ])
    ]);

    public static IReadOnlyList<ProjectMapLayerSet> All { get; } = [WebApi];
}
