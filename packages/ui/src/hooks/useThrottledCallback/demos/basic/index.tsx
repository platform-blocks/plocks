import { useState } from 'react';
import { Block, Slider, Text, useThrottledCallback } from '@plocks/ui';

export function Demo() {
  const [value, setValue] = useState(20);
  const [sent, setSent] = useState<number[]>([]);
  const send = useThrottledCallback((next: number) => setSent((prev) => [...prev, next].slice(-6)), 1000);

  return (
    <Block maw={320} fullWidth>
      <Slider
        value={value}
        onChange={(next) => {
          setValue(next);
          send(next);
        }}
      />
      <Text size="sm" ff="monospace">Sent: {sent.join(', ') || '—'}</Text>
    </Block>
  );
}
