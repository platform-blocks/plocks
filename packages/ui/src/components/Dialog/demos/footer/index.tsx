import { useState } from 'react';

import { Button, Dialog, Text } from '@plocks/ui';

const PARAGRAPHS = Array.from({ length: 12 }, (_, index) => `Clause ${index + 1}. You agree to keep scrolling until the end.`);

export function Demo() {
  const [opened, setOpened] = useState(false);
  const close = () => setOpened(false);

  return (
    <>
      <Button onPress={() => setOpened(true)}>Read the terms</Button>
      <Dialog opened={opened} title="Terms of service" h={420} onClose={close}>
        {PARAGRAPHS.map((paragraph) => (
          <Text key={paragraph} mb="sm">{paragraph}</Text>
        ))}
        <Dialog.Footer>
          <Button variant="secondary" onPress={close}>Decline</Button>
          <Button onPress={close}>Accept</Button>
        </Dialog.Footer>
      </Dialog>
    </>
  );
}
