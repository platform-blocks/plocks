import { Search } from '@plocks/ui';

export function Demo() {
  return (
    <Search
      placeholder="Search missions"
      styles={{
        frame: { borderWidth: 2, borderRadius: 999 },
        input: { fontWeight: '600' },
        startSection: { paddingEnd: 12 },
      }}
    />
  );
}
