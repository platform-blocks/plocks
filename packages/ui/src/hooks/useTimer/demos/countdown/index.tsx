import { Block, Button, Row, Text, useTimer } from '@plocks/ui';

const pad = (value: number) => String(value).padStart(2, '0');

export function Demo() {
  const timer = useTimer({ countdown: true, startMs: 90_000 });
  const running = timer.status === 'running';

  return (
    <Block gap="md" align="flex-start">
      <Text size="xl" fw="700" ff="monospace" c={timer.status === 'completed' ? 'success' : undefined}>
        {pad(timer.minutes)}:{pad(timer.seconds)}
      </Text>
      <Row gap="sm">
        <Button onPress={running ? timer.pause : timer.start}>{running ? 'Pause' : 'Start'}</Button>
        <Button variant="ghost" onPress={timer.restart}>Restart</Button>
      </Row>
    </Block>
  );
}
