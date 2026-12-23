import { useState } from 'react';

import { Button, Dialog, Text } from '@plocks/ui';

export function Demo() {
  const [opened, setOpened] = useState(false);

  return (
    <>
      <Button onPress={() => setOpened(true)}>Open settings</Button>
      <Dialog opened={opened} title="Settings" fullScreenBelow="sm" onClose={() => setOpened(false)}>
        <Text>A centered modal on wide screens, fullscreen on phones.</Text>
      </Dialog>
    </>
  );
}
