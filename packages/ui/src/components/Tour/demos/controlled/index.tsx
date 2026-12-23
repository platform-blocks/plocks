import { Button, Row, Text, Tour, useTour } from '@plocks/ui';
import type { TourStep } from '@plocks/ui';

const steps: TourStep[] = [
  { id: 'inbox', target: 'tour-controlled-inbox', title: 'Inbox', content: 'New messages land here.' },
  { id: 'archive', target: 'tour-controlled-archive', title: 'Archive', content: 'Done with a thread? Archive it.' },
  { id: 'settings', target: 'tour-controlled-settings', title: 'Settings', content: 'Tune notifications any time.' },
];

export function Demo() {
  const tour = useTour({ steps });
  return (
    <Row gap="md" align="center">
      {steps.map((step, index) => (
        <Tour.Target key={step.id} id={`tour-controlled-${step.id}`}>
          <Button variant="outline" onPress={() => tour.start(index)}>{step.id}</Button>
        </Tour.Target>
      ))}
      <Text c="dimmed">{tour.opened ? `${tour.index + 1} / ${tour.total}` : 'Closed'}</Text>
      <Tour controller={tour} />
    </Row>
  );
}
