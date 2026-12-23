import { useState } from 'react';

import { Button, Drawer, Row, Text } from '@plocks/ui';
import type { DrawerPosition } from '@plocks/ui';

const POSITIONS: DrawerPosition[] = ['start', 'end', 'top', 'bottom'];

export function Demo() {
  const [position, setPosition] = useState<DrawerPosition | null>(null);

  return (
    <>
      <Row gap="sm" wrap="wrap">
        {POSITIONS.map((value) => (
          <Button key={value} variant="secondary" onPress={() => setPosition(value)}>{value}</Button>
        ))}
      </Row>
      <Drawer
        opened={position !== null}
        position={position ?? 'end'}
        size={position === 'top' || position === 'bottom' ? '40%' : 'sm'}
        title={`Position: ${position ?? ''}`}
        onClose={() => setPosition(null)}
      >
        <Text>Swipe toward the edge on a touch device, or press Escape.</Text>
      </Drawer>
    </>
  );
}
