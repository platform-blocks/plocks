import { Rating } from '@plocks/ui';

export function Demo() {
  return (
    <Rating
      defaultValue={3}
      label="Landing"
      description="How smooth was the touchdown?"
      styles={{
        label: { textTransform: 'uppercase', letterSpacing: 1 },
        description: { fontStyle: 'italic' },
        control: { paddingVertical: 4 },
        item: { paddingHorizontal: 4 },
      }}
    />
  );
}
