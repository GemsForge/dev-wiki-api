using System.Text.Json;
using System.Text.Json.Nodes;
using DevWiki.Api.Accounts;
using DevWiki.Api.Content;
using DevWiki.Api.Data;

namespace DevWiki.Api.Endpoints;

/// <summary>Why an edit was refused, one sentence for each thing to fix.</summary>
public sealed record ContentProblem(string Message, IReadOnlyList<string> Errors);

/// <summary>
/// Lets an author replace a concept, its deck or its checks (#57). The body is the whole document, in the shape
/// <c>GET /api/v1/concepts/{id}</c> returns it. Startup only adds missing content, so an edit stays.
/// </summary>
public static class AuthorEndpoints
{
    // Stricter than reading stored content: a missing or null field is an error here, not a blank.
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web)
    {
        AllowOutOfOrderMetadataProperties = true,
        RespectNullableAnnotations = true,
        RespectRequiredConstructorParameters = true,
    };

    private static readonly IReadOnlySet<string> StackKeys = StackCatalog.All.Select(stack => stack.Key).ToHashSet();
    private static readonly IReadOnlySet<string> PartIds =
        SeedProjectMaps.All.SelectMany(map => map.Parts).Select(part => part.Id).ToHashSet();

    public static void MapAuthoring(this IEndpointRouteBuilder app)
    {
        var concepts = app.MapAuthorGroup("/api/v1/concepts/{id}");

        concepts.MapPut("", (string id, HttpRequest request, IWikiContentRepository repository, CancellationToken cancellationToken) =>
            SaveAsync<WikiConcept>(request, concept =>
            [
                .. Identity(id, concept.Id, concept.SchemaVersion, SeedConcepts.CurrentSchemaVersion),
                .. concept.Deck is null && concept.Checks is null ? Array.Empty<string>()
                    : ["Leave out deck and checks. Each has its own route."],
                .. ConceptRules.Validate(concept, StackKeys),
            ], concept => repository.SaveConceptAsync(concept, cancellationToken), cancellationToken));

        concepts.MapPut("/deck", (string id, HttpRequest request, IWikiContentRepository repository, CancellationToken cancellationToken) =>
            SaveAsync<ConceptDeck>(request, deck =>
            [
                .. Identity(id, deck.ConceptId, deck.SchemaVersion, SeedConceptDecks.CurrentSchemaVersion),
                .. DeckRules.Validate(deck, StackKeys),
            ], deck => repository.SaveDeckAsync(deck, cancellationToken), cancellationToken));

        concepts.MapPut("/checks", (string id, HttpRequest request, IWikiContentRepository repository, CancellationToken cancellationToken) =>
            SaveAsync<ConceptCheckSet>(request, checks =>
            [
                .. Identity(id, checks.ConceptId, checks.SchemaVersion, SeedConceptChecks.CurrentSchemaVersion),
                .. CheckRules.Validate(checks, StackKeys, PartIds),
            ], checks => repository.SaveChecksAsync(checks, cancellationToken), cancellationToken));
    }

    private static IEnumerable<string> Identity(string routeId, string documentId, int version, int supportedVersion)
    {
        if (documentId != routeId) yield return $"The address says '{routeId}', but the document says '{documentId}'.";
        if (version != supportedVersion) yield return $"Use schemaVersion {supportedVersion}.";
    }

    private static async Task<IResult> SaveAsync<T>(
        HttpRequest request, Func<T, IReadOnlyList<string>> validate, Func<T, Task<bool>> save, CancellationToken cancellationToken)
    {
        T document;
        try
        {
            var json = await JsonNode.ParseAsync(request.Body, cancellationToken: cancellationToken);
            if (json is null || HasEmptyItem(json)) return Refuse("The document or one of its lists has an empty item.");
            document = json.Deserialize<T>(JsonOptions)!;
        }
        // NotSupportedException: a check with no type, or a type that doesn't exist.
        catch (Exception exception) when (exception is JsonException or NotSupportedException)
        {
            return Refuse(exception.Message);
        }

        var errors = validate(document);
        if (errors.Count > 0) return Refuse([.. errors]);
        return await save(document) ? Results.NoContent() : Results.NotFound(new { message = "Wiki concept not found." });
    }

    private static IResult Refuse(params string[] errors) =>
        Results.BadRequest(new ContentProblem("Nothing was saved. Fix these, then send it again.", errors));

    private static bool HasEmptyItem(JsonNode node) => node switch
    {
        JsonArray list => list.Any(item => item is null || HasEmptyItem(item)),
        JsonObject fields => fields.Any(field => field.Value is not null && HasEmptyItem(field.Value)),
        _ => false,
    };
}
