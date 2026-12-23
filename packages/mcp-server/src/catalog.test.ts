import assert from 'node:assert/strict';
import { test } from 'node:test';

import { levenshtein, nameTokens, queryTokens } from './catalog';
import { fixtureCatalog } from './test-helpers';

const catalog = fixtureCatalog();

test('looks names up case-insensitively', () => {
  assert.equal(catalog.component('button')?.name, 'Button');
  assert.equal(catalog.component(' LINECHART ')?.name, 'LineChart');
  assert.equal(catalog.hook('usetoggle')?.name, 'useToggle');
  assert.equal(catalog.demo('button.BASIC')?.id, 'Button.basic');
  assert.equal(catalog.component('Nope'), undefined);
});

test('resolves subcomponents and component-documented hooks to their page', () => {
  assert.equal(catalog.alias('ButtonGroup')?.component.name, 'Button');
  assert.equal(catalog.alias('Button.Group')?.hook, undefined);
  const attached = catalog.alias('useButtonGroup');
  assert.equal(attached?.component.name, 'Button');
  assert.equal(attached?.hook?.signature, 'useButtonGroup(): ButtonGroupContext');
  // A real component or hook is never shadowed by an alias.
  assert.equal(catalog.alias('Button'), undefined);
});

test('lists demos by owner in docs order', () => {
  assert.deepEqual(catalog.demosOf('button').map((demo) => demo.id), ['Button.basic', 'Button.loading']);
  assert.deepEqual(catalog.demosOf('Card'), []);
});

test('finds guides by id, title and alias', () => {
  assert.equal(catalog.guide('getting-started')?.id, 'getting-started');
  assert.equal(catalog.guide('Getting Started')?.id, 'getting-started');
  assert.equal(catalog.guide('setup')?.id, 'getting-started');
  assert.equal(catalog.guide('install')?.id, 'getting-started');
  assert.equal(catalog.guide('dark-mode')?.id, 'theming');
  assert.equal(catalog.guide('changelog')?.id, 'changelog-0.10.0');
  assert.equal(catalog.guide('changelog-0.9.0')?.id, 'changelog-0.9.0');
  // An alias for a guide the snapshot does not have resolves to nothing.
  assert.equal(catalog.guide('i18n'), undefined);
});

test('collapses only widely shared props interfaces', () => {
  assert.equal(catalog.isSharedGroup('SpacingProps'), true);
  assert.equal(catalog.isSharedGroup('ButtonLabelProps'), false);
  assert.equal(catalog.isSharedGroup('Unknown'), false);
});

test('normalizes package names and reports versions', () => {
  assert.equal(catalog.packageName('charts'), '@plocks/charts');
  assert.equal(catalog.packageName('@plocks/Dates'), '@plocks/dates');
  assert.equal(catalog.packageName('nope'), undefined);
  assert.equal(catalog.version('@plocks/ui'), '9.9.9');
  assert.deepEqual(catalog.componentCategories(), ['charts', 'dates', 'feedback', 'input', 'layout', 'overlay']);
  assert.deepEqual(catalog.hookCategories(), ['layout', 'state']);
});

test('suggests near names: prefixes and substrings first, then typos', () => {
  const names = catalog.snapshot.components.map((component) => component.name);
  assert.deepEqual(catalog.suggest('Buton', names), ['Button']);
  assert.deepEqual(catalog.suggest('datepick', names), ['DatePicker', 'DatePickerInput']);
  assert.deepEqual(catalog.suggest('Chart', names), ['LineChart']);
  assert.deepEqual(catalog.suggest('Zzzzzzzz', names), []);
  assert.deepEqual(catalog.suggest('', names), []);
});

test('tokenizes names and queries', () => {
  assert.deepEqual(nameTokens('DatePickerInput'), ['date', 'picker', 'input']);
  assert.deepEqual(nameTokens('useA11yId'), ['use', 'a11y', 'id']);
  assert.deepEqual(nameTokens('Button.styles-api'), ['button', 'styles', 'api']);
  assert.deepEqual(queryTokens('How do I use a bottom sheet?'), ['bottom', 'sheet']);
  // A query made only of stop words still searches for them.
  assert.deepEqual(queryTokens('how to'), ['how', 'to']);
  assert.equal(levenshtein('kitten', 'sitting'), 3);
  assert.equal(levenshtein('', 'abc'), 3);
});

test('ranks an exact name first', () => {
  const [first] = catalog.search('Button');
  assert.deepEqual([first.type, first.name], ['component', 'Button']);
  assert.equal(first.fetch, 'get_component { "name": "Button" }');
  assert.equal(catalog.search('usetoggle')[0].name, 'useToggle');
});

test('finds components by prop name, tag, alias and what their demos show', () => {
  assert.equal(catalog.search('onSelectionChange')[0].name, 'Select');
  assert.equal(catalog.search('notification')[0].name, 'Toast');
  assert.equal(catalog.search('ButtonGroup')[0].name, 'Button');
  const sheet = catalog.search('bottom sheet').map((hit) => hit.name);
  assert.ok(sheet.indexOf('Dialog') !== -1 && sheet.indexOf('Dialog') < 2, sheet.join(', '));
  assert.equal(catalog.search('date range picker', { types: ['component'] })[0].name, 'DatePicker');
});

test('does not match shared props on every component', () => {
  assert.deepEqual(catalog.search('m', { types: ['component'] }), []);
});

test('searches guides and filters by type and limit', () => {
  assert.equal(catalog.search('install', { types: ['guide'] })[0].name, 'getting-started');
  assert.equal(catalog.search('custom fonts', { types: ['guide'] })[0].name, 'faq');
  assert.ok(catalog.search('button', { types: ['demo'] }).every((hit) => hit.type === 'demo'));
  assert.equal(catalog.search('button', { limit: 2 }).length, 2);
  assert.deepEqual(catalog.search('qwertyuiop'), []);
  assert.deepEqual(catalog.search('   '), []);
});

test('finds plurals', () => {
  assert.equal(catalog.search('buttons')[0].name, 'Button');
});
