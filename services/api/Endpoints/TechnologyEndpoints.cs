using System.Text.Json;
using DevWiki.Api.Content;
using DevWiki.Api.Data;
using Microsoft.AspNetCore.Http;

namespace DevWiki.Api.Endpoints;

public static class TechnologyEndpoints
{
    public static Task<IResult> GetAllAsync(IWikiContentRepository repository, CancellationToken cancellationToken) =>
        HandleAsync(async () => Results.Ok(await repository.GetTechnologiesAsync(cancellationToken)));

    public static Task<IResult> GetByKeyAsync(string key, IWikiContentRepository repository, CancellationToken cancellationToken) =>
        HandleAsync(async () =>
        {
            var technology = await repository.GetTechnologyAsync(key, cancellationToken);
            return technology is null
                ? Results.NotFound(new { message = "Technology not found." })
                : Results.Ok(technology);
        });

    private static async Task<IResult> HandleAsync(Func<Task<IResult>> action)
    {
        try
        {
            return await action();
        }
        catch (UnsupportedContentVersionException exception)
        {
            return Results.UnprocessableEntity(new { message = exception.Message });
        }
        catch (JsonException)
        {
            return Results.Problem("Stored technology content is invalid.", statusCode: StatusCodes.Status500InternalServerError);
        }
    }
}
