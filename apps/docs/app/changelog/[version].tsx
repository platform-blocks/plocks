import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { Markdown } from '@plocks/code';
import { Column, Flex, Link, useDeviceInfo } from '@plocks/ui';

import { CopyPageMenu } from '../../components/CopyPageMenu';
import { DocsPage } from '../../components/DocsPage';
import { DocsPageHeader } from '../../components/DocsPageHeader';
import {
  CHANGELOG_ENTRIES,
  CHANGELOG_TITLE,
  changelogEntryTitle,
  changelogPath,
  findChangelogEntry,
  type ChangelogEntry,
} from '../../config/changelog';
import { publicPath } from '../../config/publicPaths';
import changelogNotes from '../../data/generated/changelog-notes.json';
import { formatTitle, normalizeDescriptionHeadings } from '../../config/routeSeo';
import { useBrowserTitle, formatPageTitle } from '../../hooks/useBrowserTitle';

/** Prerender a static page for every release with notes. */
export function generateStaticParams(): { version: string }[] {
  return CHANGELOG_ENTRIES.map(entry => ({ version: entry.slug }));
}

/** Heading of a release page: the version is meaningless without the product in front of it. */
const pageHeading = (entry: ChangelogEntry) => (entry.unreleased ? entry.title : `plocks ${entry.title}`);

export default function ChangelogVersionPage() {
  const router = useRouter();
  const { platform: { isWeb } } = useDeviceInfo();
  const params = useLocalSearchParams<{ version?: string | string[] }>();
  const segment = Array.isArray(params.version) ? params.version[0] : params.version;
  const entry = findChangelogEntry(segment);

  useBrowserTitle(entry ? formatTitle(changelogEntryTitle(entry)) : formatPageTitle(CHANGELOG_TITLE));
  if (!entry) return <Redirect href="/changelog/" />;

  // Entries run newest first, so the neighbour before this one is the newer release.
  const index = CHANGELOG_ENTRIES.indexOf(entry);
  const newer = CHANGELOG_ENTRIES[index - 1];
  const older = CHANGELOG_ENTRIES[index + 1];

  const routeLink = (path: string) => ({
    href: publicPath(path),
    onNavigate: () => router.push(path as never),
  });
  // Bodies are imported here only, so they stay in this route's chunk.
  const markdown = (changelogNotes as Record<string, string>)[entry.slug] ?? '';
  const copyMenu = <CopyPageMenu pageTitle={pageHeading(entry)} markdown={markdown} />;

  return (
    <DocsPage editPath={entry.sourcePath}>
      <Column gap="lg">
        <Link {...routeLink('/changelog')} size="sm" variant="hover-underline">All releases</Link>

        <DocsPageHeader action={isWeb ? copyMenu : undefined}>{pageHeading(entry)}</DocsPageHeader>
        {!isWeb && <Flex direction="row" justify="flex-end">{copyMenu}</Flex>}

        {/* The file opens with `# 0.5.0`; the header above is that heading, so
            it is dropped and the sections land on h2. */}
        <Markdown>{normalizeDescriptionHeadings(markdown)}</Markdown>

        {/* Named rather than drawn with arrows: "Newer" and "Older" read the
            same in a right-to-left layout, where an arrow would point backwards. */}
        {(newer || older) && (
          <Flex direction="row" justify="space-between" gap="md" wrap="wrap">
            {older ? <Link {...routeLink(changelogPath(older))} size="sm">{`Older: ${older.title}`}</Link> : null}
            {newer ? <Link {...routeLink(changelogPath(newer))} size="sm">{`Newer: ${newer.title}`}</Link> : null}
          </Flex>
        )}
      </Column>
    </DocsPage>
  );
}
