using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

namespace DevWiki.Api.Accounts;

/// <summary>
/// The Identity tables, and nothing else: all other data access uses Dapper (AGENTS.md, #55).
/// They live in the same SQLite file as the wiki content, so one backup covers both.
/// </summary>
public sealed class AccountDbContext(DbContextOptions<AccountDbContext> options)
    : IdentityDbContext<IdentityUser>(options);
