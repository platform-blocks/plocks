import { Button } from '@plocks/ui';

export function Demo() {
  return (
    <Button
      title="Launch mission"
      variant="outline"
      styles={{
        root: { borderWidth: 2, borderStyle: 'dashed' },
        label: { letterSpacing: 1, textTransform: 'uppercase' },
      }}
    />
  );
}
