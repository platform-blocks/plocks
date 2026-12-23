import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';

import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';

import { createServer } from './server';
import { fixtureSnapshot, resourceText, textOf } from './test-helpers';

const client = new Client({ name: 'plocks-mcp-server-tests', version: '0.0.0' });
const { server } = createServer(fixtureSnapshot(), '1.2.3');

before(async () => {
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  await Promise.all([server.connect(serverTransport), client.connect(clientTransport)]);
});

after(async () => {
  await client.close();
  await server.close();
});

test('identifies itself and tells the model how to use it', () => {
  assert.deepEqual(client.getServerVersion(), { name: 'plocks', title: 'plocks docs', version: '1.2.3' });
  assert.match(client.getInstructions() ?? '', /search_docs[\s\S]*get_component[\s\S]*get_guide/);
});

test('lists every tool with a JSON schema and read-only annotations', async () => {
  const { tools } = await client.listTools();
  assert.deepEqual(
    tools.map((tool) => tool.name),
    ['list_components', 'list_hooks', 'get_component', 'get_hook', 'get_demo', 'search_docs', 'get_guide']
  );
  for (const tool of tools) {
    assert.equal(tool.inputSchema.type, 'object', tool.name);
    assert.ok(tool.description, tool.name);
    assert.equal(tool.annotations?.readOnlyHint, true, tool.name);
  }
  const component = tools.find((tool) => tool.name === 'get_component')!;
  assert.deepEqual(component.inputSchema.required, ['name']);
  assert.deepEqual(Object.keys(component.inputSchema.properties ?? {}), ['name', 'include_inherited', 'prop']);
  const search = tools.find((tool) => tool.name === 'search_docs')!;
  assert.deepEqual((search.inputSchema.properties as Record<string, { enum?: string[] }>).type.enum, ['component', 'hook', 'demo', 'guide']);
});

test('calls a tool and returns its Markdown', async () => {
  const result = await client.callTool({ name: 'get_component', arguments: { name: 'Button' } });
  assert.notEqual(result.isError, true);
  assert.match(textOf(result), /^# Button/);
});

test('reports an unknown name as a tool error the model can read', async () => {
  const result = await client.callTool({ name: 'get_hook', arguments: { name: 'useTogle' } });
  assert.equal(result.isError, true);
  assert.match(textOf(result), /Did you mean: `useToggle`\?/);
});

test('rejects arguments that do not match the schema', async () => {
  const result = await client.callTool({ name: 'search_docs', arguments: { query: 'button', limit: 500 } });
  assert.equal(result.isError, true);
  assert.match(textOf(result), /limit/);
});

test('serves the catalog and each guide as resources', async () => {
  const { resources } = await client.listResources();
  assert.deepEqual(
    resources.map((resource) => resource.uri),
    ['plocks://catalog', 'plocks://guides/conventions', 'plocks://guides/getting-started', 'plocks://guides/theming', 'plocks://guides/faq', 'plocks://guides/changelog-0.10.0', 'plocks://guides/changelog-0.9.0']
  );
  const catalog = await client.readResource({ uri: 'plocks://catalog' });
  assert.equal(catalog.contents[0].mimeType, 'text/markdown');
  assert.match(resourceText(catalog), /# plocks components \(9\)/);
  const guide = await client.readResource({ uri: 'plocks://guides/theming' });
  assert.match(resourceText(guide), /^# Theming/);
});

test('serves components and hooks through resource templates, with name completion', async () => {
  const { resourceTemplates } = await client.listResourceTemplates();
  assert.deepEqual(resourceTemplates.map((template) => template.uriTemplate), ['plocks://components/{name}', 'plocks://hooks/{name}']);

  const button = await client.readResource({ uri: 'plocks://components/Button' });
  assert.match(resourceText(button), /^# Button/);
  const toggle = await client.readResource({ uri: 'plocks://hooks/useToggle' });
  assert.match(resourceText(toggle), /^# useToggle/);
  await assert.rejects(client.readResource({ uri: 'plocks://components/Nope' }), /No component named/);

  const { completion } = await client.complete({
    ref: { type: 'ref/resource', uri: 'plocks://components/{name}' },
    argument: { name: 'name', value: 'date' },
  });
  assert.deepEqual(completion.values, ['DatePicker', 'DatePickerInput']);
});
