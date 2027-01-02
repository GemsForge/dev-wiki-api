import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, rm, stat } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const temporaryDirectory = await mkdtemp(join(tmpdir(), 'dev-wiki-setup-'));
const databasePath = join(temporaryDirectory, 'dev-wiki.db');
const server = createServer();
server.listen(0, '127.0.0.1');
await once(server, 'listening');
const port = server.address().port;
server.close();
await once(server, 'close');

const api = spawn('dotnet', ['run', '--no-launch-profile', '--project', 'services/api/DevWiki.Api.csproj'], {
  cwd: root,
  env: {
    ...process.env,
    PORT: String(port),
    ConnectionStrings__WikiDatabase: `Data Source=${databasePath}`,
  },
  stdio: ['ignore', 'pipe', 'pipe'],
});
let output = '';
let startError;
api.on('error', (error) => { startError = error; });
for (const stream of [api.stdout, api.stderr]) {
  stream.on('data', (chunk) => { output += chunk.toString(); });
}

const baseUrl = `http://localhost:${port}`;
try {
  let healthy = false;
  const deadline = Date.now() + 60_000;
  while (Date.now() < deadline) {
    if (startError) throw startError;
    if (api.exitCode !== null) throw new Error(`API exited with code ${api.exitCode}\n${output}`);
    try {
      const response = await fetch(`${baseUrl}/health`, { signal: AbortSignal.timeout(1_000) });
      healthy = response.ok && (await response.json()).status === 'ok';
      if (healthy) break;
    } catch { /* The API may still be starting. */ }
    await delay(250);
  }
  assert.ok(healthy, `API did not become healthy within 60 seconds\n${output}`);

  const contentSignal = AbortSignal.timeout(10_000);
  const healthResponse = await fetch(`${baseUrl}/api/health`, { signal: contentSignal });
  assert.equal(healthResponse.status, 200);
  const health = await healthResponse.json();
  assert.match(health.version, /^\d+\.\d+\.\d+/, 'The health endpoint has no API version');
  assert.match(health.commit, /^([0-9a-f]{40}|unknown)$/, 'The health endpoint has no commit');

  const [topicsResponse, conceptsResponse] = await Promise.all([
    fetch(`${baseUrl}/api/v1/topics`, { signal: contentSignal }),
    fetch(`${baseUrl}/api/v1/concepts`, { signal: contentSignal }),
  ]);
  assert.equal(topicsResponse.status, 200);
  assert.equal(conceptsResponse.status, 200);
  const [topics, concepts] = await Promise.all([topicsResponse.json(), conceptsResponse.json()]);
  assert.ok(topics.length > 0, 'Fresh database has no seeded topics');
  assert.ok(concepts.length > 0, 'Fresh database has no seeded concepts');
  assert.ok((await stat(databasePath)).size > 0, 'SQLite database was not created');
  console.log(`Local setup verified: ${topics.length} topics and ${concepts.length} concepts in a fresh SQLite database (API ${health.version}, commit ${health.commit.slice(0, 7)}).`);
} finally {
  if (api.pid && api.exitCode === null) {
    api.kill('SIGTERM');
    await Promise.race([once(api, 'exit'), delay(3_000)]);
    if (api.exitCode === null) api.kill('SIGKILL');
  }
  await rm(temporaryDirectory, { recursive: true, force: true });
}
