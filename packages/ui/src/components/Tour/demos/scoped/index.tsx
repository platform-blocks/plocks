import { Button, Column, Row, Tour, useTour } from '@plocks/ui';
import type { TourStep } from '@plocks/ui';

const steps = (content: string): TourStep[] => [{ id: 'save', target: 'save', title: 'Save', content }];

export function Demo() {
  const editor = useTour({ steps: steps('Saves the draft.') });
  const settings = useTour({ steps: steps('Saves your preferences.') });
  return (
    <Column gap="md">
      <Tour controller={editor}>
        <Row gap="md">
          <Button onPress={() => editor.start(0)}>Editor tour</Button>
          <Tour.Target id="save"><Button variant="outline">Save draft</Button></Tour.Target>
        </Row>
      </Tour>
      <Row gap="md">
        <Button onPress={() => settings.start(0)}>Settings tour</Button>
        <Tour.Target id="save" tour={settings}><Button variant="outline">Save settings</Button></Tour.Target>
      </Row>
      <Tour controller={settings} />
    </Column>
  );
}
