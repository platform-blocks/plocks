import { useState } from 'react';

import { Button, Drawer, Text } from '@plocks/ui';

export function Demo() {
  const [opened, setOpened] = useState(false);

  return (
    <>
      <Button onPress={() => setOpened(true)}>Open drawer</Button>
      <Drawer opened={opened} title="Notifications" onClose={() => setOpened(false)}>
        <Text>You are all caught up.</Text>
      </Drawer>
    </>
  );
}
