import assert from "node:assert/strict";
import { test } from "node:test";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createStory, inferLabels, numberedStoryTitle } from "./create-github-story.mjs";

test("infers the type and scope labels while preserving explicit labels", () => {
  assert.deepEqual(
    inferLabels("feat(api): add property updates", ["enhancement", "api"]),
    ["feature", "api", "enhancement"],
  );
  assert.deepEqual(inferLabels("fix(database): repair migration", []), ["fix", "database"]);
  assert.deepEqual(inferLabels("refactor(web): simplify controls", []), ["refactor", "web"]);
  assert.deepEqual(inferLabels("test(database): verify migration", []), ["testing", "database"]);
  const repoLabels = new Set(["feature", "documentation", "web", "readme", "ci"]);
  assert.deepEqual(inferLabels("docs(web): document edit states", ["feature"], repoLabels),
    ["documentation", "web", "feature"]);
  assert.deepEqual(inferLabels("docs(readme): document policy", [], repoLabels), ["documentation", "readme"]);
  assert.deepEqual(inferLabels("docs(ci): document workflows", [], repoLabels), ["documentation", "ci"]);
  assert.deepEqual(inferLabels("chore(ci): update workflow", []), ["chore", "ci"]);
  assert.deepEqual(inferLabels("ci(api): validate migrations", []), ["ci", "api"]);
  assert.deepEqual(inferLabels("ci(ci): adopt shared workflows", []), ["ci"]);
});

test("rejects malformed titles and unknown scopes", () => {
  assert.throws(() => inferLabels("feature(api): missing supported type"), /type\(scope\)/);
  assert.throws(() => inferLabels("feat(unknown): add support"), /Unknown story scope/);
  assert.throws(() => inferLabels("docs(runbook): document operations", [], new Set(["readme"])), /Unknown story scope/);
  assert.throws(() => inferLabels("docs(feature): document a type label", [], new Set(["feature"])), /Unknown story scope/);
  assert.throws(() => inferLabels("build(api): invalid"), /type\(scope\)/);
});

test("rejects the unsupported --project option instead of silently ignoring it", () => {
  const script = fileURLToPath(new URL("./create-github-story.mjs", import.meta.url));
  const result = spawnSync(process.execPath, [script, "--repo", "o/r", "--title", "feat(api): add pages", "--project", "7"], {
    encoding: "utf8",
  });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /Unknown option: --project/);
});

const fakeGh = ({ dispatchError } = {}) => {
  const calls = [];
  const run = (args, options = {}) => {
    calls.push({ args, options });
    if (args[0] === "api" && args[1].endsWith("/labels")) return "documentation\nreadme\nweb";
    if (args[0] === "workflow") {
      if (dispatchError) throw new Error(dispatchError);
      return "https://github.com/o/r/actions/runs/1";
    }
    return args.includes("POST") ? { number: 42, html_url: "https://github.com/o/r/issues/42" } : {};
  };
  return { calls, run };
};
const storyOptions = (title) => ({ repo: "o/r", title, labels: [], assignees: [], blockedBy: [], blocking: [] });
const fieldValue = (args, name) => args.find((arg) => arg.startsWith(`${name}=`));

test("numbers a story title after GitHub assigns the issue number", () => {
  assert.equal(numberedStoryTitle("feat(api): add pages", 42), "feat(api): WIKI-42 add pages");
  assert.equal(numberedStoryTitle("feat(api): #7 add pages", 42), "feat(api): WIKI-42 add pages");
  assert.equal(numberedStoryTitle("feat(api): WIKI-7 add pages", 42), "feat(api): WIKI-42 add pages");
});

test("creates a numberless story title, then renames it with the assigned number", () => {
  const gh = fakeGh();
  const result = createStory(storyOptions("feat(api): add pages"), gh.run);

  assert.equal(fieldValue(gh.calls[0].args, "title"), "title=feat(api): add pages");
  assert.equal(fieldValue(gh.calls[1].args, "title"), "title=feat(api): WIKI-42 add pages");
  assert.equal(result.title, "feat(api): WIKI-42 add pages");
  assert.equal(result.workflowDispatch, "dispatched");
});

test("replaces a guessed story number with the assigned one", () => {
  const gh = fakeGh();
  const result = createStory(storyOptions("feat(api): #7 add pages"), gh.run);

  assert.equal(fieldValue(gh.calls[0].args, "title"), "title=feat(api): add pages");
  assert.equal(result.title, "feat(api): WIKI-42 add pages");
});

test("validates docs scopes against the repository's labels", () => {
  const gh = fakeGh();
  const result = createStory(storyOptions("docs(readme): document policy"), gh.run);
  assert.deepEqual(gh.calls[0].args.slice(0, 2), ["api", "repos/o/r/labels"]);
  assert.equal(result.title, "docs(readme): WIKI-42 document policy");
  assert.throws(() => createStory(storyOptions("docs(runbook): document operations"), fakeGh().run), /Unknown story scope/);
});

test("reads the workflow dispatch as text and keeps the created issue when it fails", () => {
  const gh = fakeGh();
  createStory(storyOptions("feat(api): add pages"), gh.run);
  assert.deepEqual(gh.calls.at(-1).options, { json: false });
  assert.ok(!gh.calls.at(-1).args.includes("--ref"), "dispatch uses the repository default branch");

  const failing = fakeGh({ dispatchError: "workflow not found" });
  const result = createStory(storyOptions("feat(api): add pages"), failing.run);
  assert.equal(result.issueURL, "https://github.com/o/r/issues/42");
  assert.equal(result.workflowDispatch, "failed: workflow not found");
});
