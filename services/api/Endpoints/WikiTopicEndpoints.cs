using DevWiki.Api.Data;
using Microsoft.AspNetCore.Http;

namespace DevWiki.Api.Endpoints;

public static class WikiTopicEndpoints
{
    public static async Task<IResult> GetBySlugAsync(
        string slug,
        IWikiContentRepository repository,
        CancellationToken cancellationToken)
    {
        var topic = await repository.GetTopicAsync(slug, cancellationToken);
        return topic is null
            ? Results.NotFound(new { message = "Learning topic not found." })
            : Results.Ok(topic);
    }
}
