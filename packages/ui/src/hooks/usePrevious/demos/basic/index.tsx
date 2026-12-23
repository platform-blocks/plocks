import { useState } from 'react';
import { Block, Button, DataList, usePrevious } from '@plocks/ui';

export function Demo() {
  const [count, setCount] = useState(0);
  const previous = usePrevious(count);

  return (
    <Block align="flex-start">
      <DataList
        labelWidth={100}
        data={[
          { label: 'Current', value: String(count) },
          { label: 'Previous', value: previous === undefined ? '—' : String(previous) },
        ]}
      />
      <Button onPress={() => setCount((value) => value + 1)}>Increment</Button>
    </Block>
  );
}
