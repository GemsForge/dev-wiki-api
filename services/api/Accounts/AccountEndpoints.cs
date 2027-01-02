using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Antiforgery;
using Microsoft.AspNetCore.Identity;

namespace DevWiki.Api.Accounts;

/// <summary>What sign-in and sign-up send.</summary>
public sealed record Credentials(string? Email, string? Password);

/// <summary>Who is signed in, and the anti-forgery token for the next POST.</summary>
/// <param name="SignedIn">False for a guest.</param>
/// <param name="Email">The learner's email, or null for a guest.</param>
/// <param name="CsrfToken">Send it back in <see cref="AccountServices.AntiforgeryHeader"/>. It changes at sign-in and sign-out.</param>
public sealed record AccountSession(bool SignedIn, string? Email, string CsrfToken);

/// <summary>Why an account request failed, in words the web app can show.</summary>
/// <param name="Message">A sentence for the learner.</param>
/// <param name="Field">"email" or "password" when one field is at fault.</param>
public sealed record AccountProblem(string Message, string? Field = null);

/// <summary>
/// Sign-up, sign-in and sign-out (#56). Written out instead of using <c>MapIdentityApi</c>, which also adds bearer
/// tokens, two-factor and email routes that Dev Wiki doesn't offer, and checks no anti-forgery token.
/// </summary>
public static class AccountEndpoints
{
    public const int MinimumPasswordLength = 12;

    /// <summary>A limit, so nobody can keep the server busy hashing huge passwords.</summary>
    public const int MaximumPasswordLength = 128;

    private const int MaximumEmailLength = 254;

    // One message for an unknown email, a wrong password and a paused account, so none of them is given away.
    private const string SignInFailed =
        "That email and password don’t match. After 5 wrong tries, sign-in pauses for 5 minutes.";

    public static void MapAccounts(this IEndpointRouteBuilder app)
    {
        var account = app.MapGroup("/api/v1/account");
        account.MapGet("/session", GetSession);

        var changes = account.MapGroup(string.Empty).AddEndpointFilter(RequireAntiforgeryToken);
        changes.MapPost("/register", RegisterAsync).RequireRateLimiting(AccountServices.RateLimitPolicy);
        changes.MapPost("/login", SignInAsync).RequireRateLimiting(AccountServices.RateLimitPolicy);
        changes.MapPost("/logout", SignOutAsync);
    }

    private static async ValueTask<object?> RequireAntiforgeryToken(
        EndpointFilterInvocationContext context, EndpointFilterDelegate next)
    {
        var antiforgery = context.HttpContext.RequestServices.GetRequiredService<IAntiforgery>();
        return await antiforgery.IsRequestValidAsync(context.HttpContext)
            ? await next(context)
            : Results.BadRequest(new AccountProblem("This page is out of date. Reload it, then try again."));
    }

    private static IResult GetSession(HttpContext context, IAntiforgery antiforgery)
    {
        // Also sets the anti-forgery cookie and tells caches not to store the answer.
        var token = antiforgery.GetAndStoreTokens(context).RequestToken!;
        var signedIn = context.User.Identity?.IsAuthenticated == true;
        return Results.Ok(new AccountSession(signedIn, signedIn ? context.User.Identity!.Name : null, token));
    }

    private static async Task<IResult> RegisterAsync(
        Credentials credentials, UserManager<IdentityUser> users, SignInManager<IdentityUser> signIn)
    {
        var email = credentials.Email?.Trim() ?? string.Empty;
        var password = credentials.Password ?? string.Empty;
        if (email.Length > MaximumEmailLength || !new EmailAddressAttribute().IsValid(email))
            return Results.BadRequest(new AccountProblem("Enter an email address, like name@example.com.", "email"));
        if (password.Length is < MinimumPasswordLength or > MaximumPasswordLength)
            return Results.BadRequest(new AccountProblem(
                $"Use {MinimumPasswordLength} to {MaximumPasswordLength} characters.", "password"));

        var user = new IdentityUser { UserName = email, Email = email };
        var result = await users.CreateAsync(user, password);
        if (!result.Succeeded)
        {
            return result.Errors.Any(error => error.Code is "DuplicateUserName" or "DuplicateEmail")
                ? Results.Conflict(new AccountProblem("That email already has an account. Sign in instead.", "email"))
                : Results.BadRequest(new AccountProblem("That email can’t be used here. Try another one.", "email"));
        }

        await signIn.SignInAsync(user, isPersistent: true);
        return Results.NoContent();
    }

    private static async Task<IResult> SignInAsync(Credentials credentials, SignInManager<IdentityUser> signIn)
    {
        var email = credentials.Email?.Trim() ?? string.Empty;
        var password = credentials.Password ?? string.Empty;
        if (email.Length is 0 or > MaximumEmailLength || password.Length is 0 or > MaximumPasswordLength)
            return Results.Json(new AccountProblem(SignInFailed), statusCode: StatusCodes.Status401Unauthorized);

        var result = await signIn.PasswordSignInAsync(email, password, isPersistent: true, lockoutOnFailure: true);
        return result.Succeeded
            ? Results.NoContent()
            : Results.Json(new AccountProblem(SignInFailed), statusCode: StatusCodes.Status401Unauthorized);
    }

    private static async Task<IResult> SignOutAsync(SignInManager<IdentityUser> signIn)
    {
        await signIn.SignOutAsync();
        return Results.NoContent();
    }
}
