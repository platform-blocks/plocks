import { useState } from 'react';
import { Block, SegmentedControl, Text, useDidUpdate } from '@plocks/ui';

const SORTS = [
  { label: 'Newest', value: 'newest' },
  { label: 'Oldest', value: 'oldest' },
  { label: 'Popular', value: 'popular' },
];

export function Demo() {
  const [sort, setSort] = useState('newest');
  const [changes, setChanges] = useState(0);

  useDidUpdate(() => {
    setChanges((count) => count + 1);
  }, [sort]);

  return (
    <Block align="flex-start">
      <SegmentedControl data={SORTS} value={sort} onChange={setSort} />
      <Text size="sm" c="muted">Sort changed {changes} times</Text>
    </Block>
  );
}
