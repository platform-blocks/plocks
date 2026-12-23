import { useState } from 'react';
import { Block, Input, Text, useDebouncedEffect } from '@plocks/ui';

export function Demo() {
  const [note, setNote] = useState('');
  const [saves, setSaves] = useState(0);

  useDebouncedEffect(() => {
    if (note) setSaves((count) => count + 1);
  }, [note], 600);

  return (
    <Block>
      <Input label="Note" placeholder="Type, then pause…" value={note} onChangeText={setNote} />
      <Text size="sm" c="muted">Saved {saves} times</Text>
    </Block>
  );
}
