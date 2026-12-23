import { useState } from 'react';
import { Button, Row, Text, useHoldRepeat } from '@plocks/ui';

const MIN = 0;
const MAX = 100;

export function Demo() {
  const [value, setValue] = useState(50);
  const decrement = useHoldRepeat(() => setValue((v) => Math.max(MIN, v - 1)), {
    accelerate: true,
    disabled: value <= MIN,
  });
  const increment = useHoldRepeat(() => setValue((v) => Math.min(MAX, v + 1)), {
    accelerate: true,
    disabled: value >= MAX,
  });

  return (
    <Row gap="md" align="center">
      <Button variant="outline" disabled={value <= MIN} onPressIn={decrement.onPressIn} onPressOut={decrement.onPressOut}>
        −
      </Button>
      <Text ff="monospace" fw="700" ta="center" miw={40}>{value}</Text>
      <Button variant="outline" disabled={value >= MAX} onPressIn={increment.onPressIn} onPressOut={increment.onPressOut}>
        +
      </Button>
    </Row>
  );
}
