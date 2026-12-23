import { ColorInput } from '@plocks/ui';

export function Demo() {
  return (
    <ColorInput
      label="Brand color"
      defaultValue="#4ECDC4"
      styles={{
        label: { textTransform: 'uppercase', letterSpacing: 1 },
        frame: { borderWidth: 2, borderRadius: 0 },
        input: { letterSpacing: 2 },
        preview: { borderRadius: 999 },
        dropdown: { borderRadius: 0 },
      }}
    />
  );
}
