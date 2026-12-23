import { Cascader } from '@plocks/ui';

const data = [
  {
    value: 'europe',
    label: 'Europe',
    children: [
      { value: 'paris', label: 'Paris' },
      { value: 'lyon', label: 'Lyon' },
    ],
  },
  { value: 'asia', label: 'Asia', children: [{ value: 'tokyo', label: 'Tokyo' }] },
];

export function Demo() {
  return (
    <Cascader
      label="Location"
      placeholder="Choose a city"
      data={data}
      styles={{
        label: { textTransform: 'uppercase', letterSpacing: 1 },
        frame: { borderWidth: 2, borderRadius: 0 },
        input: { fontWeight: '600' },
        dropdown: { borderRadius: 0 },
        option: { paddingVertical: 14 },
      }}
    />
  );
}
