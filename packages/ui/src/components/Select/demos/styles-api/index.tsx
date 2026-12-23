import { Select } from '@plocks/ui';
import { sports } from '../data';

export function Demo() {
  return (
    <Select
      label="Favorite sport"
      placeholder="Choose a sport"
      options={sports}
      styles={{
        label: { textTransform: 'uppercase', letterSpacing: 1 },
        frame: { borderWidth: 2, borderRadius: 0 },
        input: { fontWeight: '600' },
        dropdown: { borderRadius: 0 },
      }}
    />
  );
}
