import { Block, Button, Row, Timer, useTimer } from '@plocks/ui';

export function Demo() {
  const timer = useTimer({ countdown: true, startMs: 30_000 });
  const running = timer.status === 'running';

  return (
    <Block gap="md" align="flex-start">
      <Timer timer={timer} size={40} fw="700" animate />
      <Row gap="sm">
        <Button onPress={running ? timer.pause : timer.start}>{running ? 'Pause' : 'Start'}</Button>
        <Button variant="outline" onPress={timer.restart}>Restart</Button>
      </Row>
    </Block>
  );
}
