import { Badge, Row, Text, useNetwork } from '@plocks/ui';

export function Demo() {
  const { online, type } = useNetwork();

  return (
    <Row gap="sm" align="center">
      <Badge c={online ? 'success' : 'error'}>{online ? 'Online' : 'Offline'}</Badge>
      {type ? <Text size="sm" c="muted">{type}</Text> : null}
    </Row>
  );
}
