import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

import { buildSnapshot, missingInputs, validateSnapshot } from './build-snapshot.mjs';
import { FIXTURE_DOCS, fixtureSnapshot } from './test-helpers';

const snapshot = fixtureSnapshot();
const component = (name: string) => snapshot.components.find((entry) => entry.name === name)!;
const hook = (name: string) => snapshot.hooks.find((entry) => entry.name === name)!;
const demo = (id: string) => snapshot.demos.find((entry) => entry.id === id)!;

test('reads every component with its package, category and import line', () => {
  assert.equal(snapshot.schema, 1);
  assert.equal(snapshot.components.length, 9);
  const button = component('Button');
  assert.equal(button.package, '@plocks/ui');
  assert.equal(button.category, 'input');
  assert.equal(button.since, '0.1.0');
  assert.equal(button.status, 'stable');
  // The import line and docs URL come from the llms page when there is one.
  assert.equal(button.importLine, "import { Button, ButtonGroup } from '@plocks/ui';");
  assert.equal(button.docsUrl, 'https://plocks.dev/ui/Button');
  assert.deepEqual(button.subcomponents, ['ButtonGroup', 'Button.Group']);
  assert.deepEqual(button.hooks.map((entry) => entry.name), ['useButtonGroup']);
  assert.equal(button.accessibility, 'Uses the button role.');
});

test('falls back to a constructed import line and docs URL without an llms page', () => {
  const picker = component('DatePicker');
  assert.equal(picker.importLine, "import { DatePicker } from '@plocks/dates';");
  assert.equal(picker.docsUrl, 'https://plocks.dev/components/DatePicker');
  assert.equal(picker.status, undefined);
});

test('keeps a display title only when it differs from the name', () => {
  assert.equal(component('LineChart').title, 'Line Chart');
  assert.equal(component('Button').title, undefined);
});

test('deduplicates shared props and drops internal ones', () => {
  const names = (name: string) => component(name).props.map((index) => snapshot.props[index].name);
  assert.deepEqual(names('Button'), ['title', 'onPress', 'variant', 'labelProps', 'm', 'p']);
  const margin = (name: string) => component(name).props.find((index) => snapshot.props[index].name === 'm');
  assert.equal(margin('Button'), margin('Card'));
  assert.equal(snapshot.props.filter((prop) => prop.name === 'm').length, 1);

  const variant = snapshot.props.find((prop) => prop.name === 'variant' && prop.values)!;
  assert.equal(variant.defaultValue, "'default'");
  assert.equal(variant.values, "'default' | 'filled' | 'outline'");
  assert.equal(snapshot.props.find((prop) => prop.name === 'onPress')!.required, true);
  assert.equal(snapshot.props.find((prop) => prop.name === 'title')!.required, undefined);
});

test('attaches demos with their source and skips hidden ones', () => {
  assert.deepEqual(component('Button').demos, ['Button.basic', 'Button.loading']);
  assert.equal(demo('Button.secret'), undefined);
  const basic = demo('Button.basic');
  assert.equal(basic.kind, 'component');
  assert.equal(basic.owner, 'Button');
  assert.equal(basic.name, 'basic');
  assert.equal(basic.title, 'Basics');
  assert.match(basic.code, /Launch mission/);
  assert.match(basic.sourceUrl!, /Button\/demos\/basic\/index\.tsx$/);
  assert.equal(basic.files, undefined);
});

test('keeps the fixture files a demo imports, not a second copy of index.tsx', () => {
  assert.deepEqual(demo('LineChart.basic').files!.map((file) => file.name), ['data.ts']);
});

test('takes supporting types from the llms component page', () => {
  assert.match(component('LineChart').types!, /^```ts\nexport interface LineChartSeries/);
  assert.match(component('LineChart').types!, /```$/);
  assert.equal(component('Button').types, undefined);
});

test('reads hooks with their definition and demos, skipping hidden ones', () => {
  assert.deepEqual(snapshot.hooks.map((entry) => entry.name), ['useBreakpoint', 'useDisclosure', 'useToggle']);
  const toggle = hook('useToggle');
  assert.equal(toggle.package, '@plocks/ui');
  assert.equal(toggle.category, 'state');
  assert.match(toggle.definition!, /export function useToggle/);
  assert.deepEqual(toggle.demos, ['useToggle.basic']);
  assert.equal(demo('useToggle.basic').kind, 'hook');
  assert.equal(hook('useDisclosure').definition, undefined);
  assert.equal(hook('useDisclosure').importLine, "import { useDisclosure } from '@plocks/ui';");
});

test('builds the guides: conventions from llms.txt, one per guide page, a merged FAQ, and the release notes newest first', () => {
  assert.deepEqual(snapshot.guides.map((guide) => guide.id), ['conventions', 'getting-started', 'theming', 'faq', 'changelog-0.10.0', 'changelog-0.9.0']);
  const guide = (id: string) => snapshot.guides.find((entry) => entry.id === id)!;
  assert.match(guide('conventions').body, /never `onClick`/);
  assert.match(guide('conventions').body, /Choosing between similar components/);
  assert.doesNotMatch(guide('conventions').body, /## Guides/);
  assert.equal(guide('getting-started').title, 'Getting started');
  assert.equal(guide('getting-started').summary, 'Install plocks, wire up the provider, and render your first component');
  assert.match(guide('faq').body, /## What is plocks\?[\s\S]*## Can I use custom fonts\?/);
  assert.doesNotMatch(guide('faq').body, /^Docs:/m);
  assert.equal(guide('changelog-0.10.0').title, 'Changelog: 0.10.0');
  assert.equal(guide('changelog-0.10.0').summary, 'This release adds the Gizmo component');
  assert.equal(guide('changelog-0.9.0').title, 'Changelog: 0.9.0');
});

test('the fixture snapshot is consistent, and inconsistencies are reported', () => {
  assert.deepEqual(validateSnapshot(snapshot), []);
  const broken = structuredClone(snapshot);
  broken.components[0].demos.push('Nope.missing');
  broken.guides = [];
  assert.deepEqual(validateSnapshot(broken), ['no guides', `${broken.components[0].name} lists unknown demo Nope.missing`]);
});

test('names the missing inputs instead of building from an empty docs app', () => {
  assert.deepEqual(missingInputs(FIXTURE_DOCS), []);
  const empty = mkdtempSync(join(tmpdir(), 'plocks-mcp-empty-'));
  try {
    assert.ok(missingInputs(empty).includes('data/generated/components-meta.json'));
    assert.throws(() => buildSnapshot({ docsDir: empty }), /Missing docs data/);
  } finally {
    rmSync(empty, { recursive: true, force: true });
  }
});
