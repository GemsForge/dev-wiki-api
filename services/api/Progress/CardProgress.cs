namespace DevWiki.Api.Progress;

/// <summary>How well a learner knew one card, and when it comes back (#52).</summary>
/// <param name="CardId">The card's stable ID from its deck.</param>
/// <param name="Rating">One of <see cref="CardRatings.All"/>.</param>
/// <param name="Step">How many spaced reviews in a row ended in "Got it". The web app works it out with the due date.</param>
/// <param name="RatedAt">When the learner rated it. The newest rating of a card wins.</param>
/// <param name="DueAt">When it is due for review again.</param>
public sealed record CardProgress(string CardId, string Rating, int Step, DateTimeOffset RatedAt, DateTimeOffset DueAt);

/// <summary>A learner's progress. GET answers it, and POST takes it and answers the merged result.</summary>
public sealed record LearnerProgress(IReadOnlyList<CardProgress> Cards);

public static class CardRatings
{
    public static IReadOnlyList<string> All { get; } = ["learning", "almost", "got"];
}

public static class ProgressRules
{
    /// <summary>Far more cards than Dev Wiki has, so one request can carry all of a guest's progress (#58).</summary>
    public const int MaximumCards = 500;

    public const int MaximumStep = 10;

    /// <summary>Longer than the longest wait in the web app's schedule.</summary>
    public static readonly TimeSpan MaximumWait = TimeSpan.FromDays(60);

    private const int MaximumIdLength = 200;

    /// <summary>Returns what is wrong with a request, or null when it can be saved.</summary>
    public static string? FindProblem(LearnerProgress? progress)
    {
        if (progress?.Cards is not { } cards) return "Send the rated cards in \"cards\".";
        if (cards.Count > MaximumCards) return $"Send at most {MaximumCards} cards at a time.";
        foreach (var card in cards)
        {
            if (string.IsNullOrWhiteSpace(card?.CardId) || card.CardId.Length > MaximumIdLength) return "Every card needs its ID.";
            if (!CardRatings.All.Contains(card.Rating)) return $"A rating is one of: {string.Join(", ", CardRatings.All)}.";
            if (card.Step is < 0 or > MaximumStep) return $"A step is 0 to {MaximumStep}.";
        }
        return null;
    }

    /// <summary>
    /// Pulls times from a fast clock back to now. Otherwise one rating from the future would beat every later one.
    /// </summary>
    public static CardProgress WithinClock(CardProgress card, DateTimeOffset now) => card with
    {
        RatedAt = card.RatedAt > now ? now : card.RatedAt,
        DueAt = card.DueAt > now + MaximumWait ? now + MaximumWait : card.DueAt,
    };
}
