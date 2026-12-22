import React from 'react';
import { Text, Flex } from '@plocks/ui';
import { DocsPage } from '../../components';
import { DocsPageHeader } from '../../components/DocsPageHeader';
import { ThemeDesigner } from '../../components/theme-designer/ThemeDesigner';
import { useBrowserTitle, formatPageTitle } from '../../hooks/useBrowserTitle';

export default function ThemingPage() {
  useBrowserTitle(formatPageTitle('Theme designer'));
  return <DocsPage><Flex direction="column" gap="lg">
    <DocsPageHeader>Theme designer</DocsPageHeader>
    <Text c="secondary">Start with a brand color. Explore both color schemes, tune your tokens, and export a ready-to-use theme.</Text>
    <ThemeDesigner />
  </Flex></DocsPage>;
}
