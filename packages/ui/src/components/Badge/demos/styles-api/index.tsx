import { Badge } from '@plocks/ui';

export function Demo() {
  return (
    <Badge
      variant="light"
      styles={{
        root: { borderRadius: 4, borderStyle: 'dashed', borderWidth: 1 },
        label: { letterSpacing: 1, textTransform: 'uppercase' },
      }}
    >
      In orbit
    </Badge>
  );
}
