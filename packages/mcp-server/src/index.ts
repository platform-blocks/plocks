/**
 * @plocks/mcp-server — serves the plocks docs to coding agents over stdio.
 *
 * Everything comes from dist/data.json, a snapshot written at build time, so
 * the server needs no network and no checkout of the library.
 */
import { readFileSync } from 'node:fs';

import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';

import { createServer } from './server';
import type { Snapshot } from './types';

declare const __VERSION__: string;
const VERSION = typeof __VERSION__ === 'string' ? __VERSION__ : '0.0.0-dev';

const HELP = `plocks-mcp-server ${VERSION}

A Model Context Protocol server for the plocks documentation. It speaks MCP on
stdin/stdout and is started by an MCP client, not run by hand:

  claude mcp add plocks -- npx -y @plocks/mcp-server

Options:
  -v, --version   Print the version
  -h, --help      Print this message
`;

function loadSnapshot(): Snapshot {
  const snapshot = JSON.parse(readFileSync(new URL('./data.json', import.meta.url), 'utf8')) as Snapshot;
  if (snapshot.schema !== 1) throw new Error(`Unsupported docs snapshot (schema ${String(snapshot.schema)}).`);
  return snapshot;
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  if (args.includes('--version') || args.includes('-v')) {
    process.stdout.write(`${VERSION}\n`);
    return;
  }
  if (args.includes('--help') || args.includes('-h')) {
    process.stdout.write(HELP);
    return;
  }

  const { server } = createServer(loadSnapshot(), VERSION);
  await server.connect(new StdioServerTransport());
  // stdout carries the protocol; anything for a human goes to stderr.
  process.stderr.write(`plocks-mcp-server ${VERSION} ready on stdio\n`);
}

main().catch((error: unknown) => {
  process.stderr.write(`plocks-mcp-server: ${error instanceof Error ? error.message : String(error)}\n`);
  process.exit(1);
});
