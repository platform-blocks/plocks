import { Button, Row, useToggle } from '@plocks/ui';

export function Demo() {
  const [size, toggle] = useToggle(['sm', 'md', 'lg'] as const);

  return (
    <Row gap="sm" align="center">
      <Button size={size} onPress={() => toggle()}>Size: {size}</Button>
      <Button variant="ghost" onPress={() => toggle('sm')}>Back to sm</Button>
    </Row>
  );
}
