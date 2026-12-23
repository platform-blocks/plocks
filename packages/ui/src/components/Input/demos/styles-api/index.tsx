import { Input } from '@plocks/ui';

export function Demo() {
  return (
    <Input
      label="Call sign"
      description="Shown on the mission roster"
      placeholder="Eagle"
      styles={{
        label: { textTransform: 'uppercase', letterSpacing: 1 },
        frame: { borderWidth: 2, borderRadius: 0 },
        input: { fontWeight: '600' },
      }}
    />
  );
}
