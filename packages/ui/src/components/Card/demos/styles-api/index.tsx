import { Card, Text } from '@plocks/ui';

export function Demo() {
  return (
    <Card
      withBorder
      w={320}
      styles={{
        root: { borderStyle: 'dashed', borderWidth: 2 },
        section: { paddingVertical: 12, paddingHorizontal: 16 },
      }}
    >
      <Card.Section withBorder>
        <Text fw="600">Mission brief</Text>
      </Card.Section>
      <Text mt="md">Launch window opens at 09:00 UTC.</Text>
    </Card>
  );
}
