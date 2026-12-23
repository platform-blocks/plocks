import { useState } from 'react';
import { Button, Row, Switch, Tour, useTour } from '@plocks/ui';
import type { TourStep } from '@plocks/ui';

const steps: TourStep[] = [
  { id: 'enable', target: 'tour-interaction-switch', title: 'Turn it on', content: 'Flip the switch to continue.', allowTargetInteraction: true },
  { id: 'done', target: 'tour-interaction-save', title: 'Save', content: 'Then save your changes.' },
];

export function Demo() {
  const [enabled, setEnabled] = useState(false);
  const tour = useTour({ steps });
  const toggle = (value: boolean) => {
    setEnabled(value);
    if (value && tour.opened) tour.goTo('done');
  };
  return (
    <Row gap="md" align="center">
      <Button onPress={() => tour.start(0)}>Start tour</Button>
      <Tour.Target id="tour-interaction-switch">
        <Switch checked={enabled} onChange={toggle} label="Notifications" />
      </Tour.Target>
      <Tour.Target id="tour-interaction-save">
        <Button variant="outline">Save</Button>
      </Tour.Target>
      <Tour controller={tour} />
    </Row>
  );
}
