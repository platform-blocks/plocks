import { useState } from 'react';
import { Button, Row, Text, useInterval } from '@plocks/ui';

export function Demo() {
  const [seconds, setSeconds] = useState(0);
  const interval = useInterval(() => setSeconds((s) => s + 1), 1000);

  return (
    <Row gap="md" align="center">
      <Button variant={interval.active ? 'filled' : 'outline'} onPress={interval.toggle}>
        {interval.active ? 'Stop' : 'Start'}
      </Button>
      <Text ff="monospace">{seconds}s</Text>
    </Row>
  );
}
