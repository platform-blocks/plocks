/**
 * The release notes under `changelog/`, parsed once for every consumer.
 *
 * `changelog/<version>.md` is the source of truth: the GitHub release body is
 * cut from it (publish-release.ts), and the docs site, its sitemap and the LLM
 * pages are generated from it here — nothing is copied by hand, so a note
 * edited in the repo is edited everywhere on the next build.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'fs';
import { join } from 'path';

export interface ChangelogEntry {
  /** `0.5.0`, or `unreleased` for the notes of the next release. */
  version: string;
  /** URL segment: the version with dots as dashes (`0-5-0`), so no static host mistakes `.0` for a file extension. */
  slug: string;
  /** Heading shown for the entry: the version number, or "Unreleased". */
  title: string;
  /** True for `unreleased.md` — changes on `main` that are not on npm yet. */
  unreleased: boolean;
  /** The opening paragraph, flattened to one line of plain text. */
  summary: string;
  /** The `##` section headings, in order ("Components", "Hooks", "Fixes"…). */
  sections: string[];
  /** Path of the source file from the repo root, for "Edit this page". */
  sourcePath: string;
  /** The whole file, heading included. */
  markdown: string;
}

const UNRELEASED = 'unreleased';

/** Where the notes live, relative to the repo root. */
export const CHANGELOG_DIR = 'changelog';

/** Site route of an entry; kept beside the slug rule so generators and pages agree. */
export function changelogSlug(version: string): string {
  return version.replace(/\./g, '-');
}

function compareVersionsDescending(a: string, b: string): number {
  if (a === UNRELEASED) return -1;
  if (b === UNRELEASED) return 1;
  const left = a.split('.').map(Number);
  const right = b.split('.').map(Number);
  for (let i = 0; i < Math.max(left.length, right.length); i++) {
    const diff = (right[i] ?? 0) - (left[i] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

/** Inline Markdown → plain text, for summaries shown outside a Markdown renderer. */
function plainText(markdown: string): string {
  return markdown
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/(\*\*|__)(.*?)\1/g, '$2')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Every release with notes, newest first, led by the unreleased entry when it
 * has any. A file holding only its heading (`unreleased.md` right after a
 * release) is left out rather than published as an empty page.
 */
export function readChangelog(repoRoot: string): ChangelogEntry[] {
  const dir = join(repoRoot, CHANGELOG_DIR);
  if (!existsSync(dir)) return [];

  const entries: ChangelogEntry[] = [];
  for (const file of readdirSync(dir)) {
    if (!file.endsWith('.md')) continue;
    const version = file.slice(0, -'.md'.length);
    const unreleased = version === UNRELEASED;
    if (!unreleased && !/^\d+\.\d+\.\d+$/.test(version)) continue;

    const markdown = readFileSync(join(dir, file), 'utf8').replace(/\r\n/g, '\n').trim();
    const body = markdown.replace(/^#\s+.*\n?/, '').trim();
    if (!body) continue;

    // The lead is the prose before the first section; a file that opens
    // straight on a `##` has none.
    const lead = body.split(/\n\s*\n/)[0] ?? '';
    const summary = /^(#{1,6}\s|[-*+]\s|\d+\.\s|\||>|```)/.test(lead) ? '' : plainText(lead);

    entries.push({
      version,
      slug: changelogSlug(version),
      title: unreleased ? 'Unreleased' : version,
      unreleased,
      summary,
      sections: [...body.matchAll(/^##\s+(.+)$/gm)].map(match => match[1].trim()),
      sourcePath: `${CHANGELOG_DIR}/${file}`,
      markdown,
    });
  }

  return entries.sort((a, b) => compareVersionsDescending(a.version, b.version));
}

/**
 * Writes `apps/docs/data/generated/changelog.json`, the file the /changelog
 * routes and their SEO metadata import. Returns the entries it wrote.
 */
export function writeChangelogData(repoRoot: string): ChangelogEntry[] {
  const entries = readChangelog(repoRoot);
  const outputDir = join(repoRoot, 'apps', 'docs', 'data', 'generated');
  mkdirSync(outputDir, { recursive: true });
  const output = join(outputDir, 'changelog.json');
  // The index (shared by the list page, navigation and SEO) carries no bodies:
  // a JSON file imported by two routes is hoisted into the site's common bundle.
  // The Markdown goes to its own file, imported only by the release page.
  const index = entries.map(({ markdown: _markdown, ...entry }) => entry);
  const notes = Object.fromEntries(entries.map(entry => [entry.slug, entry.markdown]));
  const notesOutput = join(outputDir, 'changelog-notes.json');
  const notesContent = `${JSON.stringify(notes, null, 2)}\n`;
  if (!existsSync(notesOutput) || readFileSync(notesOutput, 'utf8') !== notesContent) writeFileSync(notesOutput, notesContent);
  const content = `${JSON.stringify({ entries: index }, null, 2)}\n`;
  // Left alone when unchanged, so a watching bundler does not rebuild for nothing.
  if (!existsSync(output) || readFileSync(output, 'utf8') !== content) writeFileSync(output, content, 'utf8');
  return entries;
}
