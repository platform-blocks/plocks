/**
 * Wires the tools and resources onto an MCP server. Transport-agnostic:
 * index.ts connects it to stdio, the tests to an in-memory pair.
 */
import { McpServer, ResourceTemplate } from '@modelcontextprotocol/sdk/server/mcp.js';

import { createCatalog, type Catalog } from './catalog';
import { catalogOverview, getComponent, getHook, toolsFor } from './tools';
import type { Snapshot } from './types';

export const SERVER_NAME = 'plocks';

const INSTRUCTIONS = [
  'Documentation for plocks, a React Native / Expo UI library (@plocks/ui plus charts, dates, schedule, code, media, carousel, spotlight, brands, qrcode and emoji-picker packages).',
  'Before writing plocks code: find the component with search_docs or list_components, read its props with get_component, and copy patterns from get_demo.',
  'Do not guess prop names, icon names or imports; the answers here come from the library source.',
].join(' ');

const single = (value: string | string[]) => decodeURIComponent(Array.isArray(value) ? value[0] : value);

export function createServer(snapshot: Snapshot, version: string): { server: McpServer; catalog: Catalog } {
  const catalog = createCatalog(snapshot);
  const hasGuides = snapshot.guides.length > 0;
  const server = new McpServer(
    { name: SERVER_NAME, title: 'plocks docs', version },
    { instructions: hasGuides ? `${INSTRUCTIONS} get_guide covers setup, theming and conventions.` : INSTRUCTIONS }
  );

  for (const tool of toolsFor(catalog)) {
    server.registerTool(
      tool.name,
      {
        title: tool.title,
        description: tool.description,
        inputSchema: tool.inputSchema,
        annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
      },
      async (args) => {
        const result = tool.handler(catalog, args);
        return { content: [{ type: 'text' as const, text: result.text }], isError: result.isError };
      }
    );
  }

  const markdown = (uri: URL, text: string) => ({ contents: [{ uri: uri.href, mimeType: 'text/markdown', text }] });
  const startsWith = (names: string[]) => (value: string) =>
    names.filter((name) => name.toLowerCase().startsWith(value.toLowerCase())).slice(0, 100);

  server.registerResource(
    'catalog',
    'plocks://catalog',
    {
      title: 'plocks catalog',
      description: 'Every plocks component, hook and guide by name, with package versions.',
      mimeType: 'text/markdown',
    },
    async (uri) => markdown(uri, catalogOverview(catalog))
  );

  for (const guide of snapshot.guides) {
    server.registerResource(
      `guide-${guide.id}`,
      `plocks://guides/${guide.id}`,
      { title: `plocks guide: ${guide.title}`, description: guide.summary || guide.title, mimeType: 'text/markdown' },
      async (uri) => markdown(uri, guide.body)
    );
  }

  // Templates rather than ~280 listed resources: clients complete the name, and the catalog names them all.
  server.registerResource(
    'component',
    new ResourceTemplate('plocks://components/{name}', {
      list: undefined,
      complete: { name: startsWith(snapshot.components.map((component) => component.name)) },
    }),
    { title: 'plocks component', description: 'Props, types and demo ids for one component, e.g. plocks://components/Button.', mimeType: 'text/markdown' },
    async (uri, variables) => {
      const result = getComponent(catalog, { name: single(variables.name) });
      if (result.isError) throw new Error(result.text);
      return markdown(uri, result.text);
    }
  );
  server.registerResource(
    'hook',
    new ResourceTemplate('plocks://hooks/{name}', {
      list: undefined,
      complete: { name: startsWith(snapshot.hooks.map((hook) => hook.name)) },
    }),
    { title: 'plocks hook', description: 'Signature and demo ids for one hook, e.g. plocks://hooks/useDisclosure.', mimeType: 'text/markdown' },
    async (uri, variables) => {
      const result = getHook(catalog, { name: single(variables.name) });
      if (result.isError) throw new Error(result.text);
      return markdown(uri, result.text);
    }
  );

  return { server, catalog };
}
