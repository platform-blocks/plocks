import { Column, Row, Text, Timer } from '@plocks/ui';
import type { TimerSegmentType } from '@plocks/ui';

const UNITS: { type: TimerSegmentType; label: string }[] = [
  { type: 'hours', label: 'Hours' },
  { type: 'minutes', label: 'Minutes' },
  { type: 'seconds', label: 'Seconds' },
];

export function Demo() {
  return (
    <Timer countdown startMs={5_400_000} autoStart size={36} fw="700">
      <Row gap="lg">
        {UNITS.map(({ type, label }) => (
          <Column key={type} align="center" gap="xs">
            <Timer.Segment type={type} />
            <Text size="xs" c="muted" tt="uppercase" lts={1}>{label}</Text>
          </Column>
        ))}
      </Row>
    </Timer>
  );
}
