import { useState } from 'react';
import { Button, Column, Row, Text, Tour } from '@plocks/ui';
import type { TourStep } from '@plocks/ui';

const steps: TourStep[] = [
  { id: 'search', target: 'tour-card-search', title: 'Search', content: 'Find anything in seconds.' },
  { id: 'filter', target: 'tour-card-filter', title: 'Filter', content: 'Narrow results by status.' },
];

export function Demo() {
  const [opened, setOpened] = useState(false);
  return (
    <Row gap="md">
      <Button onPress={() => setOpened(true)}>Start tour</Button>
      <Tour.Target id="tour-card-search"><Button variant="outline">Search</Button></Tour.Target>
      <Tour.Target id="tour-card-filter"><Button variant="outline">Filter</Button></Tour.Target>
      <Tour
        steps={steps}
        opened={opened}
        onOpenChange={setOpened}
        cardWidth={260}
        renderCard={({ title, content, titleId, isLast, next, labels, index, total }) => (
          <Column gap="xs" p="md" bg="primary">
            <Text id={titleId} fw="700" c="white">{title}</Text>
            <Text c="white">{content}</Text>
            <Button variant="default" size="sm" onPress={next}>
              {isLast ? labels.finish : `${labels.next} (${labels.counter(index + 1, total)})`}
            </Button>
          </Column>
        )}
      />
    </Row>
  );
}
