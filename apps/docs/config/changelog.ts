/**
 * The on-site changelog, as data.
 *
 * The entries come from `changelog/*.md` at the repo root by way of
 * scripts/lib/changelog.ts (run by `npm run demos:generate`), so the pages
 * here, the sitemap and the LLM Markdown all render the same release notes the
 * GitHub releases are cut from. This index has no bodies; a release page
 * imports its Markdown from data/generated/changelog-notes.json itself, so the
 * notes stay out of the shared bundle. JSX-free: config/routeSeo.ts imports it in Node.
 */
import changelogData from '../data/generated/changelog.json';
import { GITHUB_REPO } from './urls';

export interface ChangelogEntry {
  /** `0.5.0`, or `unreleased`. */
  version: string;
  /** URL segment — the version with dots as dashes (`0-5-0`). */
  slug: string;
  /** The version number, or "Unreleased". */
  title: string;
  unreleased: boolean;
  /** Opening paragraph as one line of plain text. */
  summary: string;
  /** `##` section headings, in order. */
  sections: string[];
  /** Source file from the repo root (`changelog/0.5.0.md`). */
  sourcePath: string;
}

export const CHANGELOG_TITLE = 'Changelog';

export const CHANGELOG_SUBTITLE =
  'What changed in each plocks release — new components and hooks, fixes, and the steps to upgrade.';

export const CHANGELOG_RELEASES_URL = `${GITHUB_REPO}/releases`;

/** Newest first; an unreleased entry, when it has notes, leads. */
export const CHANGELOG_ENTRIES: ChangelogEntry[] = changelogData.entries;

/** The newest published release — the one that gets the "Latest" badge. */
export const LATEST_RELEASE: ChangelogEntry | undefined = CHANGELOG_ENTRIES.find(entry => !entry.unreleased);

export function changelogPath(entry: Pick<ChangelogEntry, 'slug'>): string {
  return `/changelog/${entry.slug}`;
}

/**
 * Looks an entry up by its route segment. The dotted version is accepted too,
 * so a hand-typed `/changelog/0.5.0` still resolves on the client.
 */
export function findChangelogEntry(segment: string | undefined): ChangelogEntry | undefined {
  if (!segment) return undefined;
  const slug = segment.replace(/^v(?=\d)/, '').replace(/\./g, '-');
  return CHANGELOG_ENTRIES.find(entry => entry.slug === slug);
}

/** Page and document title of a release page. */
export function changelogEntryTitle(entry: Pick<ChangelogEntry, 'title' | 'unreleased'>): string {
  return entry.unreleased ? 'Unreleased changes' : `plocks ${entry.title} release notes`;
}
