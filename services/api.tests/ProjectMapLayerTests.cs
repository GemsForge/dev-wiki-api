using System.Text.Json;
using Dapper;
using DevWiki.Api.Content;
using DevWiki.Api.Data;
using DevWiki.Api.Endpoints;
using Microsoft.AspNetCore.Http;
using Microsoft.Data.Sqlite;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace DevWiki.Api.Tests;

public sealed class ProjectMapLayerTests
{
    [Fact]
    public async Task MapIsReturnedWithSecurityModularityAndTestingLayersForEveryPart()
    {
        await using var database = await TestDatabase.CreateAsync();

        var map = (await database.Repository.GetMapAsync("web-api"))!;
        var partIds = map.Parts.Select(part => part.Id).ToArray();

        Assert.NotNull(map.Layers);
        Assert.Equal(new[] { "Security", "Modularity", "Testing" }, map.Layers.Select(layer => layer.Name));
        Assert.Equal(new[] { "layer-security", "layer-modularity", "layer-testing" }, map.Layers.Select(layer => layer.ColorToken));
        Assert.All(map.Layers, layer =>
        {
            Assert.Equal(partIds.Order(), layer.Entries.Select(entry => entry.PartId).Order());
            Assert.All(layer.Entries, entry => Assert.False(string.IsNullOrWhiteSpace(entry.WhatThisMeansHere)));
        });
        Assert.Empty(LayerRules.Validate(new ProjectMapLayerSet(1, map.ProjectType, map.Layers), partIds.ToHashSet()));
    }

    [Fact]
    public async Task MapEndpointIncludesLayerEntries()
    {
        await using var database = await TestDatabase.CreateAsync();
        var context = new DefaultHttpContext { RequestServices = new ServiceCollection().AddLogging().AddOptions().BuildServiceProvider() };
        await using var body = new MemoryStream();
        context.Response.Body = body;

        await (await ProjectMapEndpoints.GetByProjectTypeAsync("web-api", database.Repository, CancellationToken.None)).ExecuteAsync(context);
        using var document = JsonDocument.Parse(body.ToArray());

        var security = document.RootElement.GetProperty("layers")[0];
        Assert.Equal("layer-security", security.GetProperty("colorToken").GetString());
        Assert.Equal(6, security.GetProperty("entries").GetArrayLength());
        Assert.False(string.IsNullOrWhiteSpace(security.GetProperty("entries")[0].GetProperty("whatThisMeansHere").GetString()));
    }

    [Fact]
    public async Task ExistingCustomizedMapStillGainsLayers()
    {
        await using var database = await TestDatabase.CreateAsync();
        await using (var connection = new SqliteConnection(database.ConnectionString))
        {
            await connection.OpenAsync();
            await connection.ExecuteAsync("DELETE FROM ProjectMapLayers");
        }
        Assert.Empty((await database.Repository.GetMapAsync("web-api"))!.Layers!);

        await database.Repository.InitializeAsync();

        Assert.Equal(3, (await database.Repository.GetMapAsync("web-api"))!.Layers!.Count);
    }

    [Fact]
    public void ValidationReportsBrokenLayers()
    {
        var set = new ProjectMapLayerSet(1, "web-api",
            [new("x", "", "coral", 1, [new("request", ""), new("request", "Again"), new("kitchen", "Somewhere")])]);

        var errors = LayerRules.Validate(set, SeedProjectMaps.WebApi.Parts.Select(part => part.Id).ToHashSet());

        Assert.Contains(errors, error => error.Contains("needs a name"));
        Assert.Contains(errors, error => error.Contains("not a layer design token"));
        Assert.Contains(errors, error => error.Contains("repeats part 'request'"));
        Assert.Contains(errors, error => error.Contains("unknown part 'kitchen'"));
        Assert.Contains(errors, error => error.Contains("empty entry"));
    }

    private sealed class TestDatabase : IAsyncDisposable
    {
        private readonly string directory;
        public string ConnectionString { get; }
        public WikiContentRepository Repository { get; }

        private TestDatabase(string directory)
        {
            this.directory = directory;
            ConnectionString = $"Data Source={Path.Combine(directory, "layers.db")};Pooling=False";
            Repository = new WikiContentRepository(ConnectionString);
        }

        public static async Task<TestDatabase> CreateAsync()
        {
            var directory = Path.Combine(Path.GetTempPath(), $"dev-wiki-layer-tests-{Guid.NewGuid():N}");
            Directory.CreateDirectory(directory);
            var database = new TestDatabase(directory);
            await database.Repository.InitializeAsync();
            return database;
        }

        public ValueTask DisposeAsync()
        {
            if (Directory.Exists(directory)) Directory.Delete(directory, recursive: true);
            return ValueTask.CompletedTask;
        }
    }
}
