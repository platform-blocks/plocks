import { Block, Button, Row, Text, useStateHistory } from '@plocks/ui';

export function Demo() {
  const [value, { set, back, forward, reset }, { history, current }] = useStateHistory(1);

  return (
    <Block align="flex-start">
      <Text fw="600">{history.map((item, index) => (index === current ? `[${item}]` : item)).join('  ')}</Text>
      <Row gap="sm" wrap="wrap">
        <Button onPress={() => set(value * 2)}>Double</Button>
        <Button variant="outline" disabled={current === 0} onPress={() => back()}>Undo</Button>
        <Button variant="outline" disabled={current === history.length - 1} onPress={() => forward()}>
          Redo
        </Button>
        <Button variant="ghost" onPress={reset}>Reset</Button>
      </Row>
    </Block>
  );
}
