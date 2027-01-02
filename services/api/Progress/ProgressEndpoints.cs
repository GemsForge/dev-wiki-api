using System.Security.Claims;
using DevWiki.Api.Accounts;

namespace DevWiki.Api.Progress;

/// <summary>The signed-in learner's saved progress (#52). A guest's stays in their browser.</summary>
public static class ProgressEndpoints
{
    public static void MapProgress(this IEndpointRouteBuilder app)
    {
        var progress = app.MapLearnerGroup("/api/v1/progress");
        progress.MapGet(string.Empty, GetAsync);
        progress.MapPost(string.Empty, SaveAsync);
    }

    private static async Task<IResult> GetAsync(
        ClaimsPrincipal user, HttpResponse response, ICardProgressRepository repository, CancellationToken cancellationToken)
    {
        response.Headers.CacheControl = "no-store";
        return Results.Ok(new LearnerProgress(await repository.GetAsync(user.LearnerId(), cancellationToken)));
    }

    private static async Task<IResult> SaveAsync(
        LearnerProgress progress, ClaimsPrincipal user, HttpResponse response, ICardProgressRepository repository, CancellationToken cancellationToken)
    {
        if (ProgressRules.FindProblem(progress) is { } problem) return Results.BadRequest(new { message = problem });
        var now = DateTimeOffset.UtcNow;
        await repository.SaveAsync(user.LearnerId(), [.. progress.Cards.Select(card => ProgressRules.WithinClock(card, now))], cancellationToken);
        return await GetAsync(user, response, repository, cancellationToken);
    }
}
