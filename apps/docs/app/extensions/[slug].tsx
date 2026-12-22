import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { CodeBlock } from '@plocks/code';
import { Column, Flex, Link, Text, Title } from '@plocks/ui';
import { DocsPage } from '../../components/DocsPage';
import { DocsPageHeader } from '../../components/DocsPageHeader';
import { PackageInstallCommand } from '../../components/PackageInstallCommand';
import { RouteLink } from '../../components/RouteLink';
import { EXTENSIONS, extensionPath } from '../../config/extensions';
import { formatTitle, resolveRouteMeta } from '../../config/routeSeo';
import components from '../../data/generated/components-meta.json';
import examples from '../../data/generated/package-examples.json';
import { useBrowserTitle } from '../../hooks/useBrowserTitle';
import { componentRoute } from '../../utils/componentRoute';

const official = EXTENSIONS.filter(entry => entry.official);

export function generateStaticParams() {
  return official.map(entry => ({ slug: entry.name.slice('@plocks/'.length) }));
}

export default function PackagePage() {
  const router = useRouter();
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const entry = official.find(item => item.name === `@plocks/${slug}`);
  useBrowserTitle(entry ? formatTitle(resolveRouteMeta(extensionPath(entry.name)).title) : 'Extensions | plocks');
  if (!entry) return <Redirect href="/extensions/" />;

  const files = examples[entry.name as keyof typeof examples];
  const names = Object.entries(components)
    .filter(([, meta]) => meta.packageName === entry.name)
    .map(([name]) => name)
    .sort();

  return (
    <DocsPage>
      <Column gap="lg">
        <DocsPageHeader subtitle={entry.description.replace(/`/g, '')}>{entry.name}</DocsPageHeader>
        <Column gap="sm">
          <Title order={2}>Installation</Title>
          <Text>Install this package in your plocks app.</Text>
          <PackageInstallCommand packageName={entry.name} />
          <Link href="/getting-started/" onNavigate={() => router.push('/getting-started')}>Set up the plocks provider and peer dependencies</Link>
        </Column>
        <Column gap="sm">
          <Title order={2}>{entry.example?.split('.')[0]} example</Title>
          <CodeBlock files={files} language="tsx">{files[0].code}</CodeBlock>
        </Column>
        <Column gap="sm">
          <Title order={2}>API reference</Title>
          <Flex direction="row" wrap="wrap" gap="md">
            {names.map(name => (
              <RouteLink key={name} href={componentRoute(name)}><Text c="primary">{name}</Text></RouteLink>
            ))}
          </Flex>
        </Column>
        <Flex direction="row" gap="md">
          <Link href={entry.npmUrl} target="_blank">Package on npm</Link>
          <Link href={entry.repoUrl} target="_blank">Source on GitHub</Link>
        </Flex>
      </Column>
    </DocsPage>
  );
}
