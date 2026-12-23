import { Chip } from '@plocks/ui';

export function Demo() {
  return (
    <Chip
      dot
      variant="light"
      styles={{
        root: { borderRadius: 6, borderStyle: 'dashed' },
        label: { letterSpacing: 1, textTransform: 'uppercase' },
        dot: { borderRadius: 0 },
      }}
    >
      Docked
    </Chip>
  );
}
