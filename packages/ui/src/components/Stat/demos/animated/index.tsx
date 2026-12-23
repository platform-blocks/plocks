import { useState } from 'react';
import { Button, Flex, Stat } from '@plocks/ui';

export function Demo() {
  const [value, setValue] = useState(1284);

  return (
    <Flex direction="column" align="flex-start" gap="md">
      <Stat label="Active users" value={value} thousandSeparator animate size="lg" />
      <Button variant="outline" onPress={() => setValue((current) => current + 137)}>Refresh</Button>
    </Flex>
  );
}
