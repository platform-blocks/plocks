import { useState } from 'react';
import { Button, Row, Tour } from '@plocks/ui';
import type { TourStep } from '@plocks/ui';

const steps: TourStep[] = [
  { id: 'welcome', title: 'Welcome', content: 'A quick look at the essentials.' },
  { id: 'create', target: 'tour-basic-create', title: 'Create', content: 'Start a new project here.' },
  { id: 'share', target: 'tour-basic-share', title: 'Share', content: 'Invite your team when you are ready.', placement: 'top' },
];

export function Demo() {
  const [opened, setOpened] = useState(false);
  return (
    <Row gap="md">
      <Button onPress={() => setOpened(true)}>Start tour</Button>
      <Tour.Target id="tour-basic-create">
        <Button variant="outline">Create</Button>
      </Tour.Target>
      <Tour.Target id="tour-basic-share">
        <Button variant="outline">Share</Button>
      </Tour.Target>
      <Tour steps={steps} opened={opened} onOpenChange={setOpened} withProgress />
    </Row>
  );
}
