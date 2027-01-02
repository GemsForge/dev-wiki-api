using System.Security.Claims;
using Microsoft.AspNetCore.Antiforgery;

namespace DevWiki.Api.Accounts;

/// <summary>
/// Who may call a route (#57). Everyone who is signed in is a learner, so only Author is stored as a role.
/// </summary>
public static class RoleEndpoints
{
    /// <summary>The role that may change concepts, decks and checks.</summary>
    public const string Author = "Author";

    /// <summary>
    /// Routes for the signed-in learner's own data: 401 for a guest. Take the learner from
    /// <see cref="LearnerId"/>, never from the request, so nobody can name another learner.
    /// </summary>
    public static RouteGroupBuilder MapLearnerGroup(this IEndpointRouteBuilder app, string prefix) =>
        app.MapGroup(prefix).RequireAuthorization().RequireAntiforgeryToken();

    /// <summary>Routes that change content: 401 for a guest, 403 for a learner who isn't an author.</summary>
    public static RouteGroupBuilder MapAuthorGroup(this IEndpointRouteBuilder app, string prefix) =>
        app.MapGroup(prefix).RequireAuthorization(policy => policy.RequireRole(Author)).RequireAntiforgeryToken();

    /// <summary>The signed-in learner's <c>AspNetUsers.Id</c>, from the session cookie.</summary>
    public static string LearnerId(this ClaimsPrincipal user) =>
        user.FindFirstValue(ClaimTypes.NameIdentifier)
        ?? throw new InvalidOperationException("Only routes that require sign-in can ask for the learner.");

    /// <summary>Answers 400 to a request that changes data without a valid anti-forgery token.</summary>
    internal static RouteGroupBuilder RequireAntiforgeryToken(this RouteGroupBuilder group) =>
        group.AddEndpointFilter(async (context, next) =>
        {
            var request = context.HttpContext.Request;
            if (HttpMethods.IsGet(request.Method) || HttpMethods.IsHead(request.Method)) return await next(context);
            var antiforgery = context.HttpContext.RequestServices.GetRequiredService<IAntiforgery>();
            return await antiforgery.IsRequestValidAsync(context.HttpContext)
                ? await next(context)
                : Results.BadRequest(new AccountProblem("This page is out of date. Reload it, then try again."));
        });
}
