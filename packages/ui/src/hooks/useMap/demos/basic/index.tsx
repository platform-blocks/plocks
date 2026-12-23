import { Block, Button, Row, Text, useMap } from '@plocks/ui';

export function Demo() {
  const cart = useMap<string, number>([['Apples', 2], ['Pears', 1]]);

  return (
    <Block gap="sm" align="flex-start">
      {[...cart].map(([name, quantity]) => (
        <Row key={name} gap="sm" align="center">
          <Text miw={80}>{name}</Text>
          <Button size="sm" variant="outline" onPress={() => cart.set(name, quantity + 1)}>
            {quantity}
          </Button>
          <Button size="sm" variant="ghost" onPress={() => cart.delete(name)}>Remove</Button>
        </Row>
      ))}
      <Button onPress={() => cart.set(`Item ${cart.size + 1}`, 1)}>Add item</Button>
    </Block>
  );
}
