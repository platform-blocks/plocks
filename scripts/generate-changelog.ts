#!/usr/bin/env tsx
/**
 * Writes apps/docs/data/generated/changelog.json from `changelog/*.md`.
 *
 * generate-demos.ts runs the same step, so `npm run demos:generate` already
 * produces the file; this entry point regenerates it alone after editing a
 * release note.
 */
import path from 'path';

import { writeChangelogData } from './lib/changelog';

const entries = writeChangelogData(path.resolve(__dirname, '..'));
console.log(`generate-changelog: wrote ${entries.length} entries (${entries.map(entry => entry.version).join(', ')})`);
