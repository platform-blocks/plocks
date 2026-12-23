import { useRouter } from 'expo-router';
import { Badge, Card, Column, Flex, Link, Text, Title } from '@plocks/ui';

import { DocsPage } from '../../components/DocsPage';
import { DocsPageHeader } from '../../components/DocsPageHeader';
import {
  CHANGELOG_ENTRIES,
  CHANGELOG_RELEASES_URL,
  CHANGELOG_SUBTITLE,
  CHANGELOG_TITLE,
  LATEST_RELEASE,
  changelogPath,
} from '../../config/changelog';
import { publicPath } from '../../config/publicPaths';
import { useBrowserTitle, formatPageTitle } from '../../hooks/useBrowserTitle';

export default function ChangelogScreen() {
  useBrowserTitle(formatPageTitle(CHANGELOG_TITLE));
  const router = useRouter();

  return (
    <DocsPage>
      <Column gap="xl">
        <DocsPageHeader subtitle={CHANGELOG_SUBTITLE}>{CHANGELOG_TITLE}</DocsPageHeader>

        <Column gap="md">
          {CHANGELOG_ENTRIES.map(entry => {
            const path = changelogPath(entry);
            return (
              <Card key={entry.slug} variant="outline" p="lg">
                <Column gap="sm">
                  {/* Title spans the card, so the badge rides in its action
                      slot rather than beside it in a row it would wrap out of. */}
                  <Title
                    order={2}
                    size={24}
                    fw="bold"
                    action={
                      entry === LATEST_RELEASE ? <Badge variant="light" color="primary">Latest</Badge>
                        : entry.unreleased ? <Badge variant="light" color="gray">Not on npm yet</Badge>
                          : undefined
                    }
                  >
                    {entry.title}
                  </Title>
                  {entry.summary ? <Text c="secondary">{entry.summary}</Text> : null}
                  {entry.sections.length > 0 ? (
                    <Text size="sm" c="muted">{entry.sections.join(' · ')}</Text>
                  ) : null}
                  {/* The visible text repeats on every card, so the accessible
                      name carries the version that tells the links apart. */}
                  <Link
                    href={publicPath(path)}
                    onNavigate={() => router.push(path as never)}
                    size="sm"
                    accessibilityLabel={entry.unreleased ? 'Read the unreleased changes' : `Read the ${entry.title} release notes`}
                  >
                    Read the release notes
                  </Link>
                </Column>
              </Card>
            );
          })}
        </Column>

        <Flex direction="row" align="center" gap="xs" wrap="wrap">
          <Text size="sm" c="secondary">Each release is also published with its packages on</Text>
          <Link href={CHANGELOG_RELEASES_URL} target="_blank" size="sm">GitHub Releases</Link>
        </Flex>
      </Column>
    </DocsPage>
  );
}
