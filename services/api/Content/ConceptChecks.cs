using System.Text.Json.Serialization;

namespace DevWiki.Api.Content;

/// <summary>An exercise that proves a learner understands a concept, whatever their stack.</summary>
[JsonPolymorphic(TypeDiscriminatorPropertyName = "type")]
[JsonDerivedType(typeof(MatchCheck), CheckTypes.Match)]
[JsonDerivedType(typeof(PlaceItCheck), CheckTypes.PlaceIt)]
public abstract record ConceptCheck(string Id, string Prompt);

/// <summary>A file from one stack that the learner pairs with the job it does.</summary>
public sealed record MatchItem(string Id, string StackKey, string FileName, string? Snippet = null);

/// <summary>A job a file can do, written so it applies to every stack.</summary>
public sealed record MatchJob(string Id, string Description);

/// <summary>The correct job for one item, and why.</summary>
public sealed record MatchAnswer(string ItemId, string JobId, string Explanation);

/// <summary>Match files from several stacks to the job they do.</summary>
public sealed record MatchCheck(
    string Id,
    string Prompt,
    IReadOnlyList<MatchItem> Items,
    IReadOnlyList<MatchJob> Jobs,
    IReadOnlyList<MatchAnswer> Answers) : ConceptCheck(Id, Prompt);

/// <summary>One place in the flow a learner can choose, with why it is or isn't right.</summary>
public sealed record PlaceItOption(string PartId, bool IsCorrect, string Explanation);

/// <summary>Ask where in the flow a behavior belongs.</summary>
public sealed record PlaceItCheck(
    string Id,
    string Prompt,
    string Behavior,
    string ProjectType,
    IReadOnlyList<PlaceItOption> Options) : ConceptCheck(Id, Prompt);

/// <summary>Every check that belongs to one concept.</summary>
public sealed record ConceptCheckSet(int SchemaVersion, string ConceptId, IReadOnlyList<ConceptCheck> Checks);

public static class CheckTypes
{
    public const string Match = "match";
    public const string PlaceIt = "place-it";
}

public static class CheckRules
{
    /// <summary>Returns every rule a check set breaks; an empty list means it is valid.</summary>
    public static IReadOnlyList<string> Validate(ConceptCheckSet set, IReadOnlySet<string> knownStackKeys, IReadOnlySet<string> knownPartIds)
    {
        var errors = new List<string>();
        foreach (var duplicate in set.Checks.GroupBy(check => check.Id).Where(group => group.Count() > 1))
            errors.Add($"Checks for '{set.ConceptId}' repeat ID '{duplicate.Key}'.");

        foreach (var check in set.Checks)
        {
            if (string.IsNullOrWhiteSpace(check.Prompt)) errors.Add($"Check '{check.Id}' needs a prompt.");
            switch (check)
            {
                case MatchCheck match:
                    if (match.Items.Select(item => item.StackKey).Distinct().Count() < 2)
                        errors.Add($"Match check '{match.Id}' needs files from at least two stacks.");
                    foreach (var item in match.Items.Where(item => !knownStackKeys.Contains(item.StackKey)))
                        errors.Add($"Match check '{match.Id}' names unknown stack '{item.StackKey}'.");
                    var jobIds = match.Jobs.Select(job => job.Id).ToHashSet();
                    foreach (var item in match.Items)
                    {
                        var answers = match.Answers.Where(answer => answer.ItemId == item.Id).ToArray();
                        if (answers.Length != 1) errors.Add($"Match check '{match.Id}' needs exactly one answer for '{item.Id}'.");
                    }
                    foreach (var answer in match.Answers)
                    {
                        if (!jobIds.Contains(answer.JobId)) errors.Add($"Match check '{match.Id}' answers with unknown job '{answer.JobId}'.");
                        if (string.IsNullOrWhiteSpace(answer.Explanation)) errors.Add($"Match check '{match.Id}' has no explanation for '{answer.ItemId}'.");
                    }
                    break;
                case PlaceItCheck placeIt:
                    if (placeIt.Options.Count(option => option.IsCorrect) != 1)
                        errors.Add($"Place-it check '{placeIt.Id}' needs exactly one correct option.");
                    foreach (var option in placeIt.Options)
                    {
                        if (!knownPartIds.Contains(option.PartId)) errors.Add($"Place-it check '{placeIt.Id}' names unknown part '{option.PartId}'.");
                        if (string.IsNullOrWhiteSpace(option.Explanation)) errors.Add($"Place-it check '{placeIt.Id}' has no explanation for '{option.PartId}'.");
                    }
                    break;
            }
        }
        return errors;
    }
}

public static class SeedConceptChecks
{
    public const int CurrentSchemaVersion = 1;

    public static ConceptCheckSet EntryPoint { get; } = new(CurrentSchemaVersion, "entry-point",
    [
        new MatchCheck("entry-point-match-files", "Match each file to the job it does.",
            [
                new("program-cs", "csharp-dotnet", "Program.cs"),
                new("entrypoint-swift", "swift", "entrypoint.swift"),
                new("main-tsx", "react-typescript", "main.tsx"),
                new("habit-endpoints-cs", "csharp-dotnet", "HabitEndpoints.cs")
            ],
            [
                new("start-app", "Starts the application and connects its pieces"),
                new("handle-route", "Handles requests for one feature's routes")
            ],
            [
                new("program-cs", "start-app", "Program.cs builds the web application, registers services, maps routes, and calls Run."),
                new("entrypoint-swift", "start-app", "entrypoint.swift creates the Vapor application, configures it, and executes it."),
                new("main-tsx", "start-app", "main.tsx is the React entry point: it mounts the root component into the page."),
                new("habit-endpoints-cs", "handle-route", "An endpoints file holds one feature's handlers; Program.cs only connects it.")
            ]),
        new PlaceItCheck("entry-point-place-registration", "Where does this belong?",
            "Register the database connection so handlers can use it.", "web-api",
            [
                new("entry-point", true, "Services are registered while the app is being built, before it starts listening."),
                new("routing", false, "Routing picks a handler for a request; by then the services must already exist."),
                new("logic", false, "Logic uses the database connection, but it doesn't set it up."),
                new("data", false, "The data layer is the thing being registered; the registration itself happens at startup.")
            ])
    ]);

    public static IReadOnlyList<ConceptCheckSet> All { get; } = [EntryPoint, .. WebApiMapSeed.Checks];
}
