import { Badge, Block, useIdle } from '@plocks/ui';

export function Demo() {
  const { idle, reset } = useIdle(3000, { initialState: false });

  return (
    <Block align="flex-start" p="lg" onTouchStart={reset}>
      <Badge variant="light" color={idle ? 'gray' : 'success'}>{idle ? 'Idle' : 'Active'}</Badge>
    </Block>
  );
}
