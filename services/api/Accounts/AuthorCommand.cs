using System.Text;
using Microsoft.AspNetCore.Identity;

namespace DevWiki.Api.Accounts;

/// <summary>
/// Gives or takes away the Author role from the API's own computer (#57). No route can do this. Emails aren't
/// confirmed yet, so an address alone doesn't prove whose account it is; giving the role also takes its password.
/// </summary>
public static class AuthorCommand
{
    public const string Make = "make-author";
    public const string Remove = "remove-author";

    /// <summary>Runs the command in <paramref name="args"/>. Returns its exit code, or null when there is none.</summary>
    public static async Task<int?> TryRunAsync(IServiceProvider services, string[] args, Func<string?> readPassword, TextWriter output)
    {
        if (args is not [Make or Remove, ..]) return null;
        if (args is not [var command, var email])
        {
            await output.WriteLineAsync($"Usage: {args[0]} <email>");
            return 1;
        }

        await using var scope = services.CreateAsyncScope();
        var users = scope.ServiceProvider.GetRequiredService<UserManager<IdentityUser>>();
        var user = await users.FindByEmailAsync(email);

        if (command == Remove)
        {
            if (user is null || !await users.IsInRoleAsync(user, RoleEndpoints.Author))
            {
                await output.WriteLineAsync("No author has that email.");
                return 1;
            }
            Check(await users.RemoveFromRoleAsync(user, RoleEndpoints.Author));
            await output.WriteLineAsync("Done. An open session loses access within 30 minutes.");
            return 0;
        }

        await output.WriteLineAsync("Password for that account:");
        var password = readPassword();
        if (user is null || string.IsNullOrEmpty(password) || !await users.CheckPasswordAsync(user, password))
        {
            await output.WriteLineAsync("That email and password don’t match an account. Nothing changed.");
            return 1;
        }

        var roles = scope.ServiceProvider.GetRequiredService<RoleManager<IdentityRole>>();
        if (!await roles.RoleExistsAsync(RoleEndpoints.Author)) Check(await roles.CreateAsync(new IdentityRole(RoleEndpoints.Author)));
        if (!await users.IsInRoleAsync(user, RoleEndpoints.Author)) Check(await users.AddToRoleAsync(user, RoleEndpoints.Author));
        await output.WriteLineAsync("Done. Sign out and in again to use it.");
        return 0;
    }

    /// <summary>Reads a password without showing it. Also works when it is piped in.</summary>
    public static string? ReadHiddenPassword()
    {
        if (Console.IsInputRedirected) return Console.ReadLine();
        var password = new StringBuilder();
        while (Console.ReadKey(intercept: true) is { Key: not ConsoleKey.Enter } key)
        {
            if (key.Key == ConsoleKey.Backspace) password.Length = Math.Max(0, password.Length - 1);
            else if (!char.IsControl(key.KeyChar)) password.Append(key.KeyChar);
        }
        return password.ToString();
    }

    private static void Check(IdentityResult result)
    {
        if (!result.Succeeded) throw new InvalidOperationException(string.Join(" ", result.Errors.Select(error => error.Description)));
    }
}
