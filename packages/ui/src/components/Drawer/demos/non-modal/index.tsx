import { useState } from 'react';

import { Button, Drawer, Text } from '@plocks/ui';

export function Demo() {
  const [opened, setOpened] = useState(false);

  return (
    <>
      <Button onPress={() => setOpened((value) => !value)}>{opened ? 'Hide inspector' : 'Show inspector'}</Button>
      <Drawer opened={opened} title="Inspector" size="xs" withOverlay={false} onClose={() => setOpened(false)}>
        <Text>The page behind stays interactive.</Text>
      </Drawer>
    </>
  );
}
