import { useState } from 'react';

import { Button, Checkbox, Drawer } from '@plocks/ui';

const FILTERS = ['In stock', 'On sale', 'Free shipping', 'New arrivals'];

export function Demo() {
  const [opened, setOpened] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const close = () => setOpened(false);

  const toggle = (filter: string) =>
    setSelected((current) => (current.includes(filter) ? current.filter((item) => item !== filter) : [...current, filter]));

  return (
    <>
      <Button onPress={() => setOpened(true)}>Filters</Button>
      <Drawer opened={opened} title="Filters" position="start" onClose={close}>
        {FILTERS.map((filter) => (
          <Checkbox key={filter} label={filter} checked={selected.includes(filter)} onChange={() => toggle(filter)} mb="sm" />
        ))}
        <Drawer.Footer>
          <Button variant="secondary" onPress={() => setSelected([])}>Reset</Button>
          <Button onPress={close}>Apply</Button>
        </Drawer.Footer>
      </Drawer>
    </>
  );
}
