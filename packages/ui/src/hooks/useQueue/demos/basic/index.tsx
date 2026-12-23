import { Badge, Block, Button, Row, useQueue } from '@plocks/ui';

export function Demo() {
  const { state, queue, add, update, cleanQueue } = useQueue<number>({ initialValues: [1], limit: 2 });
  const next = Math.max(0, ...state, ...queue) + 1;

  return (
    <Block align="flex-start">
      <Row gap="xs" wrap="wrap">
        {state.map((item) => <Badge key={item}>Active {item}</Badge>)}
        {queue.map((item) => <Badge key={item} variant="outline">Waiting {item}</Badge>)}
      </Row>
      <Row gap="sm" wrap="wrap">
        <Button onPress={() => add(next)}>Add</Button>
        <Button variant="outline" onPress={() => update((items) => items.slice(1))}>Finish first</Button>
        <Button variant="ghost" onPress={cleanQueue}>Clean queue</Button>
      </Row>
    </Block>
  );
}
