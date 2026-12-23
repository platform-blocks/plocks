import { SegmentedControl } from '@plocks/ui';

const stages = [
  { label: 'Ascent', value: 'ascent' },
  { label: 'Orbit', value: 'orbit' },
  { label: 'Descent', value: 'descent' },
];

export function Demo() {
  return (
    <SegmentedControl
      defaultValue="orbit"
      data={stages}
      styles={{
        root: { borderRadius: 6, padding: 2 },
        indicator: { borderRadius: 4 },
        itemLabel: { letterSpacing: 1, textTransform: 'uppercase' },
      }}
    />
  );
}
