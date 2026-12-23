import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createCatalog } from './catalog';
import { fixtureCatalog, fixtureSnapshot } from './test-helpers';
import {
  TOOLS,
  catalogOverview,
  clip,
  getComponent,
  getDemo,
  getGuide,
  getHook,
  listComponents,
  listHooks,
  searchDocs,
  toolsFor,
} from './tools';

const catalog = fixtureCatalog();

test('clip shortens at a word boundary and leaves short text alone', () => {
  assert.equal(clip('short', 20), 'short');
  assert.equal(clip('one  two\nthree', 20), 'one two three');
  const clipped = clip('The quick brown fox jumps over the lazy dog', 20);
  assert.ok(clipped.length <= 20 && clipped.endsWith('…'), clipped);
  assert.equal(clipped, 'The quick brown fox…');
});

// list_components ------------------------------------------------------------

test('list_components: every name grouped by package, without descriptions', () => {
  const { text, isError } = listComponents(catalog);
  assert.equal(isError, undefined);
  assert.match(text, /^# plocks components \(9\)/);
  assert.match(text, /\*\*@plocks\/ui\*\* \(6\): Button, Card, Dialog, IconButton, Select, Toast/);
  assert.match(text, /\*\*@plocks\/dates\*\* \(2\): DatePicker, DatePickerInput/);
  assert.match(text, /Categories: charts, dates, feedback, input, layout, overlay\./);
  assert.doesNotMatch(text, /pressable button/);
});

test('list_components: a package filter adds descriptions and accepts the short name', () => {
  const { text } = listComponents(catalog, { package: 'dates' });
  assert.match(text, /^# plocks components: @plocks\/dates \(2\)/);
  assert.match(text, /- `DatePicker` \(dates\) — An inline calendar panel for picking a date\./);
  assert.doesNotMatch(text, /Button/);
  assert.equal(listComponents(catalog, { package: '@plocks/dates' }).text, text);
});

test('list_components: category and package filters combine', () => {
  const { text } = listComponents(catalog, { category: 'input' });
  assert.match(text, /category input \(3\)/);
  assert.match(text, /- `Button` \(ui\)/);
  assert.match(listComponents(catalog, { package: 'ui', category: 'layout' }).text, /\(1\)\n\n- `Card`/);
  assert.equal(listComponents(catalog, { package: 'charts', category: 'input' }).text, 'No components match @plocks/charts and category input.');
});

test('list_components: unknown filters answer with the valid values', () => {
  const pkg = listComponents(catalog, { package: 'chart' });
  assert.equal(pkg.isError, true);
  assert.match(pkg.text, /No package `chart`.*Did you mean: `charts`\?.*Packages: ui, dates, charts\./);
  const category = listComponents(catalog, { category: 'inputs' });
  assert.equal(category.isError, true);
  assert.match(category.text, /Did you mean: `input`\?/);
});

// list_hooks -----------------------------------------------------------------

test('list_hooks: names by category, plus the hooks documented with a component', () => {
  const { text } = listHooks(catalog);
  assert.match(text, /^# plocks hooks \(3\)/);
  assert.match(text, /\*\*state\*\* \(2\): useDisclosure, useToggle/);
  assert.match(text, /Documented with their component \(1\): useButtonGroup \(Button\)/);
  assert.doesNotMatch(text, /useInternal/);
});

test('list_hooks: a category filter adds descriptions', () => {
  const { text } = listHooks(catalog, { category: 'State' });
  assert.match(text, /^# plocks hooks: state \(2\)/);
  assert.match(text, /- `useToggle` — Switch between two or more values/);
  const unknown = listHooks(catalog, { category: 'stat' });
  assert.equal(unknown.isError, true);
  assert.match(unknown.text, /Did you mean: `state`\?.*Categories: layout, state\./);
});

// get_component --------------------------------------------------------------

test('get_component: header, props, hooks, accessibility and demo ids', () => {
  const { text, isError } = getComponent(catalog, { name: 'button' });
  assert.equal(isError, undefined);
  assert.match(text, /^# Button\n\nA pressable button/);
  assert.match(text, /- Package: `@plocks\/ui` \(9\.9\.9\)/);
  assert.match(text, /- Import: `import \{ Button, ButtonGroup \} from '@plocks\/ui';`/);
  assert.match(text, /- Category: input · Since: 0\.1\.0 · Status: stable/);
  assert.match(text, /- Also exported: `ButtonGroup`, `Button\.Group`/);
  assert.doesNotMatch(text, /- Install:/);
  assert.match(text, /## Props \(6\)/);
  assert.match(text, /- `title`: string — Button text\./);
  assert.match(text, /- `onPress` \(required\): \(\) => void — Called when the button is pressed\./);
  assert.match(text, /- `variant`: ButtonVariant \('default' \| 'filled' \| 'outline'\) = 'default' — Visual variant\./);
  assert.match(text, /## Hooks\n\n- `useButtonGroup\(\): ButtonGroupContext` — Reads the surrounding ButtonGroup\./);
  assert.match(text, /## Accessibility\n\nUses the button role\./);
  assert.match(text, /## Demos \(2\)[^\n]*\n\n- `Button\.basic` — Basics: Label a button/);
  assert.doesNotMatch(text, /debugId|Button\.secret/);
});

test('get_component: shared props collapse to names, narrow interfaces stay in full, long descriptions are clipped', () => {
  const { text } = getComponent(catalog, { name: 'Button' });
  assert.match(text, /- SpacingProps: `m` `p`/);
  assert.doesNotMatch(text, /Margin on all sides/);
  assert.match(text, /- `labelProps`: TextProps — Props for the label\./);
  assert.doesNotMatch(text, /END-OF-VARIANT/);

  const full = getComponent(catalog, { name: 'Button', include_inherited: true }).text;
  assert.match(full, /- `m`: SpacingValue — Margin on all sides\. \(from SpacingProps\)/);
  assert.doesNotMatch(full, /Shared props, by the interface/);
});

test('get_component: `prop` returns one prop untruncated', () => {
  const { text } = getComponent(catalog, { name: 'Button', prop: 'Variant' });
  assert.match(text, /^# Button · `variant`/);
  assert.match(text, /END-OF-VARIANT/);
  assert.match(getComponent(catalog, { name: 'Button', prop: 'm' }).text, /\(from SpacingProps\)/);
  const unknown = getComponent(catalog, { name: 'Button', prop: 'varient' });
  assert.equal(unknown.isError, true);
  assert.match(unknown.text, /`Button` has no prop `varient`\. Did you mean: `variant`\?/);
});

test('get_component: a separate package shows its install line, title and types', () => {
  const { text } = getComponent(catalog, { name: 'LineChart' });
  assert.match(text, /- Install: `npm install @plocks\/charts` alongside `@plocks\/ui`/);
  assert.match(text, /## Types\n\n```ts\nexport interface LineChartSeries/);
});

test('get_component: subcomponents resolve to their page', () => {
  const { text, isError } = getComponent(catalog, { name: 'buttongroup' });
  assert.equal(isError, undefined);
  assert.match(text, /^# Button\n\n`ButtonGroup` is part of `Button`; this is that page\./);
});

test('get_component: unknown names get a suggestion, hooks get redirected', () => {
  const typo = getComponent(catalog, { name: 'Buton' });
  assert.equal(typo.isError, true);
  assert.match(typo.text, /No component named `Buton`\. Did you mean: `Button`\?/);
  const hook = getComponent(catalog, { name: 'useToggle' });
  assert.equal(hook.isError, true);
  assert.match(hook.text, /is a hook, not a component\. Use `get_hook`\./);
  const nothing = getComponent(catalog, { name: 'Xyzzyplugh' });
  assert.doesNotMatch(nothing.text, /Did you mean/);
  assert.match(nothing.text, /search_docs/);
});

// get_hook -------------------------------------------------------------------

test('get_hook: description, import, definition and demo ids', () => {
  const { text, isError } = getHook(catalog, { name: 'usetoggle' });
  assert.equal(isError, undefined);
  assert.match(text, /^# useToggle\n\nSwitch between two or more values/);
  assert.match(text, /- Import: `import \{ useToggle \} from '@plocks\/ui';`/);
  assert.match(text, /- Category: state · Since: 0\.5\.0 · Status: stable/);
  assert.match(text, /## Definition\n\n```ts\nexport function useToggle/);
  assert.match(text, /- `useToggle\.basic` — Boolean toggle/);
});

test('get_hook: a hook without a definition or demos still answers', () => {
  const { text } = getHook(catalog, { name: 'useDisclosure' });
  assert.match(text, /^# useDisclosure/);
  assert.doesNotMatch(text, /## Definition|## Demos/);
});

test('get_hook: hooks documented with a component point at it', () => {
  const { text, isError } = getHook(catalog, { name: 'useButtonGroup' });
  assert.equal(isError, undefined);
  assert.match(text, /- Documented with: `Button`/);
  assert.match(text, /```ts\nuseButtonGroup\(\): ButtonGroupContext\n```/);
});

test('get_hook: unknown names get a suggestion, components get redirected', () => {
  const typo = getHook(catalog, { name: 'useTogle' });
  assert.equal(typo.isError, true);
  assert.match(typo.text, /No hook named `useTogle`\. Did you mean: `useToggle`\?/);
  assert.match(getHook(catalog, { name: 'Button' }).text, /is a component, not a hook\. Use `get_component`\./);
});

// get_demo -------------------------------------------------------------------

test('get_demo: by id, with description, source and link', () => {
  const { text, isError } = getDemo(catalog, { id: 'button.basic' });
  assert.equal(isError, undefined);
  assert.match(text, /^# Button\.basic — Basics\n\nLabel a button/);
  assert.match(text, /```tsx\nimport \{ Button \} from '@plocks\/ui';[\s\S]*Launch mission[\s\S]*\n```/);
  assert.match(text, /Source: https:\/\/github\.com\/platform-blocks\/plocks\/blob\/main\//);
});

test('get_demo: includes the fixture files the demo imports', () => {
  const { text } = getDemo(catalog, { id: 'LineChart.basic' });
  assert.match(text, /`data\.ts`\n\n```ts\nexport const SERIES/);
  assert.equal(text.match(/```tsx/g)!.length, 1);
});

test('get_demo: by component and demo name or title, including hooks', () => {
  assert.match(getDemo(catalog, { component: 'Button', demo: 'loading' }).text, /^# Button\.loading/);
  assert.match(getDemo(catalog, { component: 'button', demo: 'Loading State' }).text, /^# Button\.loading/);
  assert.match(getDemo(catalog, { component: 'useToggle', demo: 'basic' }).text, /^# useToggle\.basic/);
});

test('get_demo: a component alone lists its demos, or returns its only one', () => {
  const list = getDemo(catalog, { component: 'Button' });
  assert.match(list.text, /^# Button demos \(2\)\n\n- `Button\.basic`/);
  assert.match(getDemo(catalog, { component: 'Dialog' }).text, /^# Dialog\.bottomsheet/);
  assert.equal(getDemo(catalog, { component: 'Card' }).text, '`Card` has no demos.');
});

test('get_demo: unknown demos list the real ones, unknown owners get a suggestion', () => {
  const demo = getDemo(catalog, { id: 'Button.loadin' });
  assert.equal(demo.isError, true);
  assert.match(demo.text, /`Button` has no demo `loadin`\. Did you mean: `loading`\?\n\nDemos of `Button`:\n- `Button\.basic`/);
  const owner = getDemo(catalog, { id: 'Buton.basic' });
  assert.equal(owner.isError, true);
  assert.match(owner.text, /No component or hook named `Buton`\. Did you mean: `Button`/);
  assert.equal(getDemo(catalog, {}).isError, true);
  assert.equal(getDemo(catalog, { id: 'Button.secret' }).isError, true);
});

// search_docs ----------------------------------------------------------------

test('search_docs: ranked results with the call that fetches each', () => {
  const { text, isError } = searchDocs(catalog, { query: 'button' });
  assert.equal(isError, undefined);
  assert.match(text, /^# Results for "button" \(\d+\)\n\n1\. \*\*Button\*\* \(component\) — A pressable button/);
  assert.match(text, /`get_component \{ "name": "Button" \}`/);
  assert.match(text, /`get_demo \{ "id": "Button\.basic" \}`/);
});

test('search_docs: names the package of results outside @plocks/ui', () => {
  assert.match(searchDocs(catalog, { query: 'line chart' }).text, /1\. \*\*LineChart\*\* \(component, @plocks\/charts\)/);
});

test('search_docs: type and limit narrow the results', () => {
  const hooks = searchDocs(catalog, { query: 'toggle', type: 'hook' }).text;
  assert.match(hooks, /\*\*useToggle\*\* \(hook\)/);
  assert.doesNotMatch(hooks, /\(demo\)|\(component/);
  assert.match(searchDocs(catalog, { query: 'button', limit: 1 }).text, /\(1\)\n\n1\. [^\n]*\n[^\n]*$/);
  assert.match(searchDocs(catalog, { query: 'install' }).text, /\*\*getting-started\*\* \(guide\)[\s\S]*`get_guide \{ "topic": "getting-started" \}`/);
});

test('search_docs: no results is an answer, not an error; an empty query is an error', () => {
  const none = searchDocs(catalog, { query: 'qwertyuiop' });
  assert.equal(none.isError, undefined);
  assert.match(none.text, /^No results for "qwertyuiop"\./);
  assert.match(searchDocs(catalog, { query: 'Buton' }).text, /Did you mean: `Button`/);
  assert.equal(searchDocs(catalog, { query: '  ' }).isError, true);
});

// get_guide ------------------------------------------------------------------

test('get_guide: no topic lists the guides', () => {
  const { text } = getGuide(catalog);
  assert.match(text, /^# plocks guides \(6\)/);
  assert.match(text, /- `getting-started` — Getting started: Install plocks/);
  assert.match(text, /- `faq` — FAQ/);
});

test('get_guide: returns the guide body for an id or an alias', () => {
  assert.match(getGuide(catalog, { topic: 'getting-started' }).text, /^# Getting started\n\nInstall plocks[\s\S]*npm install @plocks\/ui/);
  assert.equal(getGuide(catalog, { topic: 'setup' }).text, getGuide(catalog, { topic: 'getting-started' }).text);
  assert.match(getGuide(catalog, { topic: 'Theme' }).text, /^# Theming/);
  assert.match(getGuide(catalog, { topic: 'conventions' }).text, /never `onClick`/);
  assert.match(getGuide(catalog, { topic: 'release notes' }).text, /^# plocks 0\.10\.0 release notes/);
  assert.match(getGuide(catalog, { topic: 'changelog-0.9.0' }).text, /Widget/);
});

test('get_guide: falls back to the closest guide, then to the list', () => {
  const closest = getGuide(catalog, { topic: 'custom fonts' });
  assert.equal(closest.isError, undefined);
  assert.match(closest.text, /^_Closest guide to "custom fonts": `faq`\._\n\n# plocks FAQ/);
  const unknown = getGuide(catalog, { topic: 'zzz' });
  assert.equal(unknown.isError, true);
  assert.match(unknown.text, /^No guide for `zzz`\.\n\nGuides:\n- `conventions`/);
  assert.match(getGuide(catalog, { topic: 'thmeing' }).text, /Did you mean: `theming`\?/);
});

// definitions ----------------------------------------------------------------

test('every tool has a snake_case name, a description and a schema', () => {
  assert.deepEqual(
    TOOLS.map((tool) => tool.name),
    ['list_components', 'list_hooks', 'get_component', 'get_hook', 'get_demo', 'search_docs', 'get_guide']
  );
  for (const tool of TOOLS) {
    assert.match(tool.name, /^[a-z]+(_[a-z]+)*$/);
    assert.ok(tool.description.length > 40, tool.name);
    assert.equal(typeof tool.inputSchema, 'object');
  }
});

test('get_guide names the guides the snapshot has, and is left out when there are none', () => {
  const guide = toolsFor(catalog).find((tool) => tool.name === 'get_guide')!;
  assert.ok(guide.description.endsWith('Topics: "conventions", "getting-started", "theming", "faq", "changelog-<version>" (0.10.0, 0.9.0).'), guide.description);
  const bare = createCatalog({ ...fixtureSnapshot(), guides: [] });
  assert.equal(toolsFor(bare).some((tool) => tool.name === 'get_guide'), false);
  assert.equal(toolsFor(bare).length, TOOLS.length - 1);
});

test('the catalog overview covers packages, components, hooks and guides', () => {
  const text = catalogOverview(catalog);
  assert.match(text, /^# plocks documentation catalog\n\nPackages: `@plocks\/ui` 9\.9\.9/);
  assert.match(text, /# plocks components \(9\)[\s\S]*# plocks hooks \(3\)[\s\S]*# plocks guides \(6\)/);
});
