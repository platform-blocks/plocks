import { Button, Row, Text, useCounter } from '@plocks/ui';

export function Demo() {
  const [count, { increment, decrement, reset }] = useCounter(4, { min: 0, max: 10, step: 2 });

  return (
    <Row gap="sm" align="center">
      <Button variant="outline" onPress={decrement}>−2</Button>
      <Text fw="600" miw={32} ta="center">{count}</Text>
      <Button variant="outline" onPress={increment}>+2</Button>
      <Button variant="ghost" onPress={reset}>Reset</Button>
    </Row>
  );
}
