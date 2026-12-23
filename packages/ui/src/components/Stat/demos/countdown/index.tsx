import { useMemo } from 'react';
import { Stat } from '@plocks/ui';

export function Demo() {
  const launch = useMemo(() => Date.now() + 3 * 86_400_000 + 5 * 3_600_000, []);

  return (
    <Stat w={220}>
      <Stat.Countdown label="Launch in" targetDate={launch} completedLabel="Live" />
    </Stat>
  );
}
