import React from 'react';
import { View } from 'react-native';
import {
  Text,
  Column,
  Badge,
  Divider,
} from '@plocks/ui';
import { CodeBlock } from '@plocks/code';
import { DocsPage } from 'components';
import { DocsPageHeader } from '../../components/DocsPageHeader';
import { GUIDE_SOURCE_PATHS } from '../../utils/sourceLinks';
import AccessibilityDemoWithProvider from '../../components/examples/AccessibilityDemo';
import {
  ACCESSIBILITY_BADGES,
  ACCESSIBILITY_EXAMPLE_LEAD,
  ACCESSIBILITY_EXAMPLE_SNIPPET,
  ACCESSIBILITY_EXAMPLE_TITLE,
  ACCESSIBILITY_INTERACTIVE_LEAD,
  ACCESSIBILITY_INTERACTIVE_TITLE,
  ACCESSIBILITY_INTRO,
  ACCESSIBILITY_OUTRO,
  ACCESSIBILITY_SECTIONS,
  ACCESSIBILITY_TITLE,
} from '../../config/accessibility';

const BulletList: React.FC<{ items: string[] }> = ({ items }) => (
  <Column gap="xs">
    {items.map((item, index) => (
      <Text key={`${item}-${index}`} variant="p">
        • {item}
      </Text>
    ))}
  </Column>
);

const AccessibilityPage = () => {
  return (
    <DocsPage editPath={GUIDE_SOURCE_PATHS['/accessibility']}>
      <Column gap="2xl">
        <Column gap="md">
          <DocsPageHeader>{ACCESSIBILITY_TITLE}</DocsPageHeader>
          <Text variant="p" c="secondary">
            {ACCESSIBILITY_INTRO}
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {ACCESSIBILITY_BADGES.map(({ label, color }) => (
              <Badge key={label} variant="outline" color={color}>{label}</Badge>
            ))}
          </View>
        </Column>

        <Column gap="xl">
          {ACCESSIBILITY_SECTIONS.map(({ title, lead, items }) => (
            <Column key={title} gap="md">
              <Text variant="h2">{title}</Text>
              <Text variant="p" c="secondary">
                {lead}
              </Text>
              <BulletList items={items} />
            </Column>
          ))}
        </Column>

        <Column gap="md">
          <Text variant="h2">{ACCESSIBILITY_EXAMPLE_TITLE}</Text>
          <Text variant="p" c="secondary">
            {ACCESSIBILITY_EXAMPLE_LEAD}
          </Text>
          <CodeBlock language="tsx" spoiler={false}>
            {ACCESSIBILITY_EXAMPLE_SNIPPET}
          </CodeBlock>
        </Column>

        <Divider />

        <Column gap="lg">
          <Text variant="h2">{ACCESSIBILITY_INTERACTIVE_TITLE}</Text>
          <Text variant="p" c="secondary">
            {ACCESSIBILITY_INTERACTIVE_LEAD}
          </Text>
          <AccessibilityDemoWithProvider />
        </Column>

        <Text variant="p" c="muted">
          {ACCESSIBILITY_OUTRO}
        </Text>
      </Column>
    </DocsPage>
  );
};

export default AccessibilityPage;
