import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { buildSnapshot } from './build-snapshot.mjs';
import { createCatalog, type Catalog } from './catalog';
import type { Snapshot } from './types';

export const PACKAGE_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

/** A small docs app in the shape the docs generators write. */
export const FIXTURE_DOCS = join(PACKAGE_ROOT, 'src/__fixtures__/docs');

export const FIXTURE_PACKAGES = [
  { name: '@plocks/ui', version: '9.9.9' },
  { name: '@plocks/charts', version: '9.9.9' },
  { name: '@plocks/dates', version: '9.9.9' },
];

export function fixtureSnapshot(): Snapshot {
  return buildSnapshot({ docsDir: FIXTURE_DOCS, packages: FIXTURE_PACKAGES });
}

export function fixtureCatalog(): Catalog {
  return createCatalog(fixtureSnapshot());
}

/** The text of a tool result. */
export const textOf = (result: unknown): string =>
  ((result as { content?: { type: string; text?: string }[] }).content ?? []).map((part) => part.text ?? '').join('\n');

/** The text of the first entry of a resource read. */
export const resourceText = (result: { contents: object[] }): string => String((result.contents[0] as { text?: string }).text ?? '');
