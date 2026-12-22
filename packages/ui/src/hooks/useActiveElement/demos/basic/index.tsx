import { useActiveElement, Text, Input } from '@plocks/ui';

export function Demo() {
  return (
    <>
      <Input label="Focus this field" />
      <Text>{useActiveElement()?.tagName ?? 'No focused element'}</Text>
    </>
  );
}
