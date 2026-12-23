import { Stat } from '@plocks/ui';

export function Demo() {
  return (
    <Stat
      loading
      label="Revenue"
      value={48250}
      diff={8}
      description="Last 30 days"
      w={220}
    />
  );
}
