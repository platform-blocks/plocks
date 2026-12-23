import { useState } from 'react';
import { Badge, Button, Row, useTimeout } from '@plocks/ui';

export function Demo() {
  const [saved, setSaved] = useState(false);
  const { start, clear } = useTimeout(() => setSaved(false), 2000);

  return (
    <Row gap="md" align="center">
      <Button
        onPress={() => {
          setSaved(true);
          start();
        }}
      >
        Save
      </Button>
      <Button variant="ghost" onPress={clear}>Keep badge</Button>
      {saved ? <Badge variant="light">Saved</Badge> : null}
    </Row>
  );
}
