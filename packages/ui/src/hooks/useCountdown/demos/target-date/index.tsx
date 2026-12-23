import { useMemo } from 'react';
import { Block, Row, Text, useCountdown } from '@plocks/ui';

export function Demo() {
  const targetDate = useMemo(() => Date.now() + 3 * 86_400_000 + 4 * 3_600_000, []);
  const { days, hours, minutes, seconds } = useCountdown({ targetDate });
  const parts = [
    { label: 'days', value: days },
    { label: 'hours', value: hours },
    { label: 'min', value: minutes },
    { label: 'sec', value: seconds },
  ];

  return (
    <Row gap="lg">
      {parts.map((part) => (
        <Block key={part.label} align="center" gap={2}>
          <Text size="xl" fw="700" ff="monospace">{String(part.value).padStart(2, '0')}</Text>
          <Text size="xs" c="muted" tt="uppercase">{part.label}</Text>
        </Block>
      ))}
    </Row>
  );
}
