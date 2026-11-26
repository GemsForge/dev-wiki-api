namespace DevWiki.Api.Content;

/// <summary>Where a learner will meet a card's idea in one stack, such as a file or a call.</summary>
public sealed record CardLocation(string StackKey, string Location, string? FileName = null);

/// <summary>One collectible flip card: a question, its answer, and a short flow of 2–4 steps.</summary>
public sealed record ConceptCard(
    string Id,
    int Number,
    string Rarity,
    string Question,
    string Answer,
    IReadOnlyList<string> FlowSteps,
    IReadOnlyList<CardLocation> WhereYoullFindIt);

/// <summary>The deck of cards a learner studies for one concept.</summary>
public sealed record ConceptDeck(int SchemaVersion, string ConceptId, IReadOnlyList<ConceptCard> Cards);

public static class CardRarities
{
    public const string Common = "common";
    public const string Rare = "rare";
    public const string Epic = "epic";
    public const string Legendary = "legendary";

    public static IReadOnlyList<string> All { get; } = [Common, Rare, Epic, Legendary];
}

public static class DeckRules
{
    public const int MinFlowSteps = 2;
    public const int MaxFlowSteps = 4;

    /// <summary>Returns every rule a deck breaks; an empty list means the deck is valid.</summary>
    public static IReadOnlyList<string> Validate(ConceptDeck deck, IReadOnlySet<string> knownStackKeys)
    {
        var errors = new List<string>();
        if (deck.Cards.Count == 0) errors.Add($"Deck '{deck.ConceptId}' has no cards.");
        foreach (var duplicate in deck.Cards.GroupBy(card => card.Number).Where(group => group.Count() > 1))
            errors.Add($"Deck '{deck.ConceptId}' repeats card number {duplicate.Key}.");
        foreach (var duplicate in deck.Cards.GroupBy(card => card.Id).Where(group => group.Count() > 1))
            errors.Add($"Deck '{deck.ConceptId}' repeats card ID '{duplicate.Key}'.");
        foreach (var card in deck.Cards)
        {
            if (card.Number < 1) errors.Add($"Card '{card.Id}' needs a positive card number.");
            if (!CardRarities.All.Contains(card.Rarity)) errors.Add($"Card '{card.Id}' has unknown rarity '{card.Rarity}'.");
            if (string.IsNullOrWhiteSpace(card.Question) || string.IsNullOrWhiteSpace(card.Answer))
                errors.Add($"Card '{card.Id}' needs a question and an answer.");
            if (card.FlowSteps.Count is < MinFlowSteps or > MaxFlowSteps)
                errors.Add($"Card '{card.Id}' has {card.FlowSteps.Count} flow steps; it needs {MinFlowSteps}–{MaxFlowSteps}.");
            if (card.WhereYoullFindIt.Count == 0) errors.Add($"Card '{card.Id}' has no 'where you'll find it' examples.");
            foreach (var location in card.WhereYoullFindIt.Where(location => !knownStackKeys.Contains(location.StackKey)))
                errors.Add($"Card '{card.Id}' names unknown stack '{location.StackKey}'.");
        }
        return errors;
    }
}

public static class SeedConceptDecks
{
    public const int CurrentSchemaVersion = 1;

    public static ConceptDeck EntryPoint { get; } = new(CurrentSchemaVersion, "entry-point",
    [
        new("entry-point-what-runs-first", 1, CardRarities.Common,
            "What runs first when a web API starts?",
            "The entry point. It builds the application, registers what it needs, connects routes, and starts listening.",
            ["Build the app", "Register services", "Connect routes", "Start listening"],
            [
                new("csharp-dotnet", "Top of the file, before `builder.Build()`", "Program.cs"),
                new("swift", "`entrypoint.swift`, inside `main()`", "entrypoint.swift")
            ]),
        new("entry-point-register-before-build", 2, CardRarities.Rare,
            "Why must services be registered before the app is built?",
            "Building the app locks the list of services. Anything a handler asks for later has to be on that list already.",
            ["Register services", "Build the app", "Handlers ask for services"],
            [
                new("csharp-dotnet", "`builder.Services.Add…` calls before `builder.Build()`", "Program.cs"),
                new("swift", "`app.databases.use(…)` inside `configure(_:)`", "configure.swift")
            ]),
        new("entry-point-keep-it-wiring", 3, CardRarities.Epic,
            "What belongs in the entry point, and what doesn't?",
            "Wiring belongs there: services, middleware, and routes. Feature rules belong in logic and handlers, so the entry point stays short.",
            ["Entry point wires pieces", "Routes hand off to handlers", "Handlers call logic"],
            [
                new("csharp-dotnet", "`app.MapHabitEndpoints()` extension method", "Program.cs"),
                new("swift", "`try routes(app)` call", "configure.swift"),
                new("react-typescript", "`createRoot(...).render(<App />)`", "main.tsx")
            ])
    ]);

    public static IReadOnlyList<ConceptDeck> All { get; } = [EntryPoint, .. WebApiMapSeed.Decks];
}
