using System.Threading.RateLimiting;
using Microsoft.AspNetCore.CookiePolicy;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Identity;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;

namespace DevWiki.Api.Accounts;

/// <summary>Sets up accounts: Identity, the session cookie, anti-forgery and attempt limits (#56).</summary>
public static class AccountServices
{
    /// <summary>Session cookie name. The web proxy forwards it by name (<c>functions/api/[[path]].ts</c>).</summary>
    public const string SessionCookie = "devwiki_session";

    /// <summary>Anti-forgery cookie name. The web proxy forwards it by name too.</summary>
    public const string AntiforgeryCookie = "devwiki_csrf";

    /// <summary>Header that carries the anti-forgery token on every POST.</summary>
    public const string AntiforgeryHeader = "X-DevWiki-CSRF";

    /// <summary>
    /// The visitor's address, set by the web proxy. <c>CF-Connecting-IP</c> can't be used here: Cloudflare replaces
    /// it with one fixed address when a Worker calls another zone. Only the proxy can reach the public API address,
    /// because Cloudflare Access asks for its service token.
    /// </summary>
    public const string ClientAddressHeader = "X-DevWiki-Client-IP";

    public const string RateLimitPolicy = "account";

    public static void AddAccounts(this IServiceCollection services, string connectionString, IConfiguration configuration)
    {
        services.AddDbContext<AccountDbContext>(options => options.UseSqlite(connectionString));

        // The keys sign the cookies. Beside the database they outlive a restart or a new release, so nobody is signed out.
        var database = Path.GetFullPath(new SqliteConnectionStringBuilder(connectionString).DataSource);
        services.AddDataProtection()
            .SetApplicationName("dev-wiki")
            .PersistKeysToFileSystem(new DirectoryInfo(Path.Combine(Path.GetDirectoryName(database)!, "keys")));

        services.AddIdentity<IdentityUser, IdentityRole>(options =>
            {
                options.User.RequireUniqueEmail = true;
                // The username is the email, and real emails contain characters such as an apostrophe.
                options.User.AllowedUserNameCharacters = string.Empty;
                // Length protects better than forced symbols, and is easier to remember.
                options.Password.RequiredLength = AccountEndpoints.MinimumPasswordLength;
                options.Password.RequireDigit = false;
                options.Password.RequireLowercase = false;
                options.Password.RequireUppercase = false;
                options.Password.RequireNonAlphanumeric = false;
                options.Lockout.MaxFailedAccessAttempts = 5;
                options.Lockout.DefaultLockoutTimeSpan = TimeSpan.FromMinutes(5);
            })
            .AddEntityFrameworkStores<AccountDbContext>();

        services.ConfigureApplicationCookie(options =>
        {
            options.Cookie.Name = SessionCookie;
            options.ExpireTimeSpan = TimeSpan.FromDays(14);
            options.SlidingExpiration = true;
            // The API has no sign-in page to redirect to. The web app needs the plain status.
            options.Events.OnRedirectToLogin = context => SetStatus(context.Response, StatusCodes.Status401Unauthorized);
            options.Events.OnRedirectToAccessDenied = context => SetStatus(context.Response, StatusCodes.Status403Forbidden);
        });
        services.AddAntiforgery(options =>
        {
            options.Cookie.Name = AntiforgeryCookie;
            options.HeaderName = AntiforgeryHeader;
        });
        // Marks every cookie Secure here because the API itself is reached over plain HTTP, behind the tunnel.
        services.Configure<CookiePolicyOptions>(options =>
        {
            options.Secure = CookieSecurePolicy.Always;
            options.HttpOnly = HttpOnlyPolicy.Always;
            options.MinimumSameSitePolicy = SameSiteMode.Lax;
        });

        var attemptsPerMinute = configuration.GetValue("ACCOUNT_ATTEMPTS_PER_MINUTE", 10);
        services.AddRateLimiter(options =>
        {
            options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
            options.OnRejected = async (context, cancellationToken) =>
                await context.HttpContext.Response.WriteAsJsonAsync(
                    new AccountProblem("Too many tries. Wait a minute, then try again."), cancellationToken);
            options.AddPolicy(RateLimitPolicy, context => RateLimitPartition.GetFixedWindowLimiter(
                context.Request.Headers[ClientAddressHeader].ToString() is { Length: > 0 } address ? address : "local",
                _ => new FixedWindowRateLimiterOptions { PermitLimit = attemptsPerMinute, Window = TimeSpan.FromMinutes(1) }));
        });
        services.AddAuthorization();
    }

    private static Task SetStatus(HttpResponse response, int status)
    {
        response.StatusCode = status;
        return Task.CompletedTask;
    }

    /// <summary>Adds any missing Identity tables. Existing tables and wiki content stay as they are.</summary>
    public static async Task MigrateAccountsAsync(this IServiceProvider services)
    {
        await using var scope = services.CreateAsyncScope();
        await scope.ServiceProvider.GetRequiredService<AccountDbContext>().Database.MigrateAsync();
    }
}
