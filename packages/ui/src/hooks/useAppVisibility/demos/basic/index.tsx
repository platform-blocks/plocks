import { useEffect, useState } from 'react';
import { Badge, Row, Text, useAppVisibility } from '@plocks/ui';

export function Demo() {
  const visibility = useAppVisibility();
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    if (visibility === 'hidden') return;
    const id = setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => clearInterval(id);
  }, [visibility]);

  return (
    <Row gap="sm" align="center">
      <Badge c={visibility === 'visible' ? 'success' : 'gray'}>{visibility}</Badge>
      <Text>{seconds}s visible</Text>
    </Row>
  );
}
