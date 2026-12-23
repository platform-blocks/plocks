import { TreeSelect } from '@plocks/ui';

const data = [
  {
    id: 'fruit',
    label: 'Fruit',
    children: [
      { id: 'apple', label: 'Apple' },
      { id: 'banana', label: 'Banana' },
    ],
  },
  { id: 'vegetable', label: 'Vegetable', children: [{ id: 'carrot', label: 'Carrot' }] },
];

export function Demo() {
  return (
    <TreeSelect
      mode="multiple"
      label="Food"
      data={data}
      defaultValue={['apple', 'carrot']}
      styles={{
        label: { textTransform: 'uppercase', letterSpacing: 1 },
        frame: { borderWidth: 2, borderRadius: 0 },
        pill: { borderRadius: 0 },
        dropdown: { borderRadius: 0 },
      }}
    />
  );
}
