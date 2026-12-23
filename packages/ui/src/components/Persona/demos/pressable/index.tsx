import { useState } from 'react';
import { Icon, Persona } from '@plocks/ui';

export function Demo() {
  const [selected, setSelected] = useState(false);

  return (
    <Persona
      name="Grace Hopper"
      secondaryText="grace@example.com"
      avatar={{ initials: 'GH', color: 'primary.5' }}
      presence="busy"
      onPress={() => setSelected((current) => !current)}
      rightSection={selected ? <Icon name="check" size={18} color="primary" /> : null}
      w={280}
    />
  );
}
