import { useState } from 'react';
import { AutoComplete } from '@plocks/ui';
import type { AutoCompleteOption } from '@plocks/ui';

const genres = ['Pop', 'Rock', 'Hip Hop', 'Jazz', 'Classical', 'Electronic', 'Country'].map((label) => ({
  label,
  value: label.toLowerCase(),
}));

export function Demo() {
  const [selected, setSelected] = useState<AutoCompleteOption[]>(genres.slice(0, 4));

  const toggle = (option: AutoCompleteOption) =>
    setSelected((current) =>
      current.some((item) => item.value === option.value)
        ? current.filter((item) => item.value !== option.value)
        : [...current, option]
    );

  return (
    <AutoComplete
      label="Music genres"
      data={genres}
      onSelect={toggle}
      multiSelect
      selectedValues={selected}
      maxDisplayedValues={2}
      minSearchLength={0}
      fullWidth
    />
  );
}
