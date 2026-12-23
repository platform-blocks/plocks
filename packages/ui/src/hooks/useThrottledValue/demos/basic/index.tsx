import { useState } from 'react';
import { Block, DataList, Slider, useThrottledValue } from '@plocks/ui';

export function Demo() {
  const [value, setValue] = useState(20);
  const throttled = useThrottledValue(value, 500);

  return (
    <Block maw={320} fullWidth>
      <Slider value={value} onChange={setValue} />
      <DataList
        labelWidth={150}
        data={[
          { label: 'Live', value: String(value) },
          { label: 'Throttled (500ms)', value: String(throttled) },
        ]}
      />
    </Block>
  );
}
