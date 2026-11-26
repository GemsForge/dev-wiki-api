using DevWiki.Api.Content;

namespace DevWiki.Api.Data;

public interface IWikiContentRepository
{
    Task InitializeAsync(CancellationToken cancellationToken = default);
    Task<IReadOnlyList<TopicSummary>> GetTopicsAsync(string? stack, CancellationToken cancellationToken = default);
    Task<WikiTopic?> GetTopicAsync(string slug, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<WikiConceptSummary>> GetConceptsAsync(CancellationToken cancellationToken = default);
    Task<WikiConcept?> GetConceptAsync(string id, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<Technology>> GetTechnologiesAsync(CancellationToken cancellationToken = default);
    Task<Technology?> GetTechnologyAsync(string key, CancellationToken cancellationToken = default);
    Task<ProjectMap?> GetMapAsync(string projectType, CancellationToken cancellationToken = default);
}
