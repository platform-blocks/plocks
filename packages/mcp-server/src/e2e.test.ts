/**
 * End to end: build the package (against the fixture docs, into a temp
 * folder), start the built server as a child process and talk MCP to it over
 * stdio the way a client does.
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';

import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

import { FIXTURE_DOCS, PACKAGE_ROOT, resourceText, textOf } from './test-helpers';

const outDir = mkdtempSync(join(tmpdir(), 'plocks-mcp-server-'));
const entry = join(outDir, 'index.js');
const { version } = JSON.parse(readFileSync(join(PACKAGE_ROOT, 'package.json'), 'utf8')) as { version: string };

let client: Client;
let buildLog = '';

before(async () => {
  buildLog = execFileSync(process.execPath, ['build.mjs', '--docs', FIXTURE_DOCS, '--out', outDir], { cwd: PACKAGE_ROOT, encoding: 'utf8' });
  client = new Client({ name: 'plocks-mcp-server-e2e', version: '0.0.0' });
  // cwd is the temp folder, so the server cannot be finding anything in the repo.
  await client.connect(new StdioClientTransport({ command: process.execPath, args: [entry], cwd: outDir, stderr: 'ignore' }));
});

after(async () => {
  await client?.close();
  rmSync(outDir, { recursive: true, force: true });
});

test('the build writes an executable entry, the snapshot and the license notices', () => {
  assert.match(buildLog, /9 components, 3 hooks, 6 demos, 6 guides/);
  assert.ok(readFileSync(entry, 'utf8').startsWith('#!/usr/bin/env node\n'));
  assert.ok(statSync(entry).mode & 0o111, 'index.js is executable');
  assert.equal(JSON.parse(readFileSync(join(outDir, 'data.json'), 'utf8')).schema, 1);
  assert.match(readFileSync(join(outDir, 'THIRD_PARTY_LICENSES.md'), 'utf8'), /## @modelcontextprotocol\/sdk@/);
  assert.ok(!existsSync(join(outDir, 'node_modules')));
});

test('completes the initialize handshake', () => {
  assert.deepEqual(client.getServerVersion(), { name: 'plocks', title: 'plocks docs', version });
  assert.ok(client.getServerCapabilities()?.tools);
  assert.ok(client.getServerCapabilities()?.resources);
});

test('lists the tools', async () => {
  const { tools } = await client.listTools();
  assert.deepEqual(
    tools.map((tool) => tool.name).sort(),
    ['get_component', 'get_demo', 'get_guide', 'get_hook', 'list_components', 'list_hooks', 'search_docs']
  );
});

test('answers get_component and search_docs from the bundled snapshot', async () => {
  const component = await client.callTool({ name: 'get_component', arguments: { name: 'Button' } });
  assert.notEqual(component.isError, true);
  assert.match(textOf(component), /^# Button[\s\S]*- `onPress` \(required\)[\s\S]*- `Button\.basic`/);

  const search = await client.callTool({ name: 'search_docs', arguments: { query: 'bottom sheet', limit: 3 } });
  assert.match(textOf(search), /Dialog/);
});

test('answers get_demo and reads a resource', async () => {
  const demo = await client.callTool({ name: 'get_demo', arguments: { id: 'useToggle.basic' } });
  assert.match(textOf(demo), /const \[on, toggle\] = useToggle\(\);/);
  const catalog = await client.readResource({ uri: 'plocks://catalog' });
  assert.match(resourceText(catalog), /# plocks documentation catalog/);
});

test('--version and --help answer on stdout without starting the server', () => {
  assert.equal(execFileSync(process.execPath, [entry, '--version'], { encoding: 'utf8' }).trim(), version);
  assert.match(execFileSync(process.execPath, [entry, '--help'], { encoding: 'utf8' }), /claude mcp add plocks -- npx -y @plocks\/mcp-server/);
});
