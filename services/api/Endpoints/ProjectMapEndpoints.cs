using System.Text.Json;
using DevWiki.Api.Content;
using DevWiki.Api.Data;
using Microsoft.AspNetCore.Http;

namespace DevWiki.Api.Endpoints;

public static class ProjectMapEndpoints
{
    public static async Task<IResult> GetByProjectTypeAsync(
        string projectType,
        IWikiContentRepository repository,
        CancellationToken cancellationToken)
    {
        try
        {
            var map = await repository.GetMapAsync(projectType, cancellationToken);
            return map is null
                ? Results.NotFound(new { message = "Project map not found." })
                : Results.Ok(map);
        }
        catch (UnsupportedContentVersionException exception)
        {
            return Results.UnprocessableEntity(new { message = exception.Message });
        }
        catch (JsonException)
        {
            return Results.Problem("Stored map content is invalid.", statusCode: StatusCodes.Status500InternalServerError);
        }
    }
}
