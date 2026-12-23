import { Stat } from '@plocks/ui';

export function Demo() {
  return (
    <Stat
      label="Revenue"
      value={48250}
      prefix="$"
      thousandSeparator
      description="Last 30 days"
      w={220}
    />
  );
}
