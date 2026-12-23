import { useState } from 'react';

import { Text, TextArea } from '@plocks/ui';

const LIMIT = 200;

export function Demo() {
  const [value, setValue] = useState('');

  return (
    <TextArea
      label="Feedback"
      placeholder="Tell us what you think"
      value={value}
      onChangeText={setValue}
      maxLength={LIMIT}
      rows={3}
      fullWidth
      bottomSectionPointerEvents="none"
      bottomSection={
        <Text size="xs" c="secondary" ta="right">
          {value.length} / {LIMIT}
        </Text>
      }
    />
  );
}
