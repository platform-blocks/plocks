import { useState } from 'react';
import { Block, Slider, Text, useThrottledEffect } from '@plocks/ui';

export function Demo() {
  const [value, setValue] = useState(20);
  const [runs, setRuns] = useState(0);

  useThrottledEffect(() => {
    setRuns((count) => count + 1);
  }, [value], 1000);

  return (
    <Block maw={320} fullWidth>
      <Slider value={value} onChange={setValue} />
      <Text size="sm" c="muted">Effect ran {runs} times</Text>
    </Block>
  );
}
