import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { changelogSlug, readChangelog } from '../lib/changelog';

function fixture(files: Record<string, string>): string {
  const root = mkdtempSync(join(tmpdir(), 'plocks-changelog-'));
  mkdirSync(join(root, 'changelog'));
  for (const [name, content] of Object.entries(files)) writeFileSync(join(root, 'changelog', name), content);
  return root;
}

test('orders releases newest first by version, not by file name', () => {
  const root = fixture({
    '0.9.0.md': '# 0.9.0\n\nNine.\n',
    '0.10.0.md': '# 0.10.0\n\nTen.\n',
    '0.10.1.md': '# 0.10.1\n\nTen one.\n',
    'notes.md': '# Not a release\n\nIgnored.\n',
  });
  assert.deepEqual(readChangelog(root).map(entry => entry.version), ['0.10.1', '0.10.0', '0.9.0']);
});

test('skips an unreleased file that holds only its heading, and leads with one that has notes', () => {
  const released = { '0.1.0.md': '# 0.1.0\n\nFirst.\n' };
  assert.deepEqual(readChangelog(fixture({ ...released, 'unreleased.md': '# Unreleased\n' })).map(e => e.version), ['0.1.0']);
  const entries = readChangelog(fixture({ ...released, 'unreleased.md': '# Unreleased\n\n## Fixes\n\n- One.\n' }));
  assert.deepEqual(entries.map(e => e.version), ['unreleased', '0.1.0']);
  assert.equal(entries[0].unreleased, true);
  assert.equal(entries[0].title, 'Unreleased');
  assert.equal(entries[0].summary, '', 'a file that opens on a section has no lead paragraph');
  assert.deepEqual(entries[0].sections, ['Fixes']);
});

test('derives the slug, summary, sections and source path', () => {
  const [entry] = readChangelog(fixture({
    '0.5.0.md': '# 0.5.0\n\nAdds `useForm` and a\n[calendar](https://example.com).\n\n## Components\n\n- A.\n\n## Fixes\n\n- B.\n',
  }));
  assert.equal(entry.slug, '0-5-0');
  assert.equal(changelogSlug('1.12.3'), '1-12-3');
  assert.equal(entry.summary, 'Adds useForm and a calendar.');
  assert.deepEqual(entry.sections, ['Components', 'Fixes']);
  assert.equal(entry.sourcePath, 'changelog/0.5.0.md');
  assert(entry.markdown.startsWith('# 0.5.0'));
});
