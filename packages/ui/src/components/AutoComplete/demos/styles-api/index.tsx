import { AutoComplete } from '@plocks/ui';

const sports = [
  { label: 'Football', value: 'football' },
  { label: 'Basketball', value: 'basketball' },
  { label: 'Tennis', value: 'tennis' },
];

export function Demo() {
  return (
    <AutoComplete
      label="Favorite sport"
      placeholder="Search for a sport"
      data={sports}
      minSearchLength={1}
      styles={{
        label: { textTransform: 'uppercase', letterSpacing: 1 },
        frame: { borderWidth: 2, borderRadius: 0 },
        input: { fontWeight: '600' },
        dropdown: { borderRadius: 0 },
      }}
    />
  );
}
