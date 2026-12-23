import { IconButton } from '@plocks/ui';

export function Demo() {
  return (
    <IconButton
      icon="star"
      variant="outline"
      tooltip="Favorite"
      styles={{
        root: { borderWidth: 2, borderStyle: 'dashed' },
        icon: { transform: [{ rotate: '15deg' }] },
      }}
    />
  );
}
