import { useState } from 'react';
import { Editable } from '@plocks/ui';

export function Demo() {
  const [title, setTitle] = useState('Untitled document');

  return (
    <Editable
      value={title}
      onChange={setTitle}
      placeholder="Add a title"
      accessibilityLabel="Document title"
      size="xl"
      fw="semibold"
      w={280}
    />
  );
}
