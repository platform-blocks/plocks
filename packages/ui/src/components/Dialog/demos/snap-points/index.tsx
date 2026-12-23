import { useState } from 'react';

import { Button, Dialog, Text } from '@plocks/ui';

const STOPS = Array.from({ length: 16 }, (_, index) => `Stop ${index + 1}`);

export function Demo() {
  const [opened, setOpened] = useState(false);
  const [snap, setSnap] = useState(0);

  return (
    <>
      <Button onPress={() => setOpened(true)}>Show route</Button>
      <Dialog
        opened={opened}
        variant="bottomsheet"
        title="Route"
        snapPoints={[0.3, 0.6, 1]}
        activeSnapPoint={snap}
        onActiveSnapPointChange={setSnap}
        onClose={() => setOpened(false)}
      >
        {STOPS.map((stop) => (
          <Text key={stop} mb="sm">{stop}</Text>
        ))}
      </Dialog>
    </>
  );
}
