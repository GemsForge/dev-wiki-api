namespace DevWiki.Api.Content;

public static class ConceptRules
{
    /// <summary>Returns every rule a concept breaks; an empty list means the concept is valid.</summary>
    public static IReadOnlyList<string> Validate(WikiConcept concept, IReadOnlySet<string> knownStackKeys)
    {
        var errors = new List<string>();
        if (string.IsNullOrWhiteSpace(concept.Title) || string.IsNullOrWhiteSpace(concept.Summary) || string.IsNullOrWhiteSpace(concept.Category))
            errors.Add($"Concept '{concept.Id}' needs a title, a summary and a category.");
        if (concept.ReadTimeMinutes < 1) errors.Add($"Concept '{concept.Id}' needs a read time of at least 1 minute.");
        foreach (var section in concept.Sections.Where(section => string.IsNullOrWhiteSpace(section.Heading) || string.IsNullOrWhiteSpace(section.Explanation)))
            errors.Add($"Section '{section.Heading}' needs a heading and an explanation.");
        foreach (var duplicate in concept.Examples.GroupBy(example => example.Id).Where(group => group.Count() > 1))
            errors.Add($"Concept '{concept.Id}' repeats example ID '{duplicate.Key}'.");
        foreach (var example in concept.Examples)
        {
            foreach (var key in example.StackKeys.Where(key => !knownStackKeys.Contains(key)))
                errors.Add($"Example '{example.Id}' names unknown stack '{key}'.");
        }
        return errors;
    }
}
