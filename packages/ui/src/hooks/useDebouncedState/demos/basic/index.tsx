import { Block, Input, Text, useDebouncedState } from '@plocks/ui';

export function Demo() {
  const [query, setQuery] = useDebouncedState('', 300);

  return (
    <Block>
      <Input label="Search" placeholder="Type to search…" onChangeText={setQuery} />
      <Text size="sm" c="muted">Debounced: {query || '—'}</Text>
    </Block>
  );
}
