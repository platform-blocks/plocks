import { Badge, Block, Button, Row, useListState } from '@plocks/ui';

export function Demo() {
  const [items, handlers] = useListState(['Alpha', 'Beta', 'Gamma']);

  return (
    <Block align="flex-start">
      <Row gap="xs" wrap="wrap">
        {items.map((item, index) => (
          <Badge key={`${item}-${index}`} variant="light">{item}</Badge>
        ))}
      </Row>
      <Row gap="sm" wrap="wrap">
        <Button onPress={() => handlers.append(`Item ${items.length + 1}`)}>Append</Button>
        <Button variant="outline" onPress={() => handlers.reorder({ from: 0, to: items.length - 1 })}>
          First to last
        </Button>
        <Button variant="outline" onPress={() => handlers.apply((item) => item.toUpperCase())}>
          Uppercase
        </Button>
        <Button variant="ghost" onPress={handlers.pop}>Pop</Button>
      </Row>
    </Block>
  );
}
