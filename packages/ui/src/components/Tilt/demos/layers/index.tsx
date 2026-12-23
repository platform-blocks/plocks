import { Badge, Surface, Text, Tilt } from '@plocks/ui';

export function Demo() {
  return (
    <Tilt maxRotate={20}>
      <Surface w={240} h={150} p="lg" radius="lg" withBorder>
        <Tilt.Layer depth={60}>
          <Text fw="bold" size="xl">Floating title</Text>
        </Tilt.Layer>
        <Tilt.Layer depth={120} mt="md">
          <Badge>Closer still</Badge>
        </Tilt.Layer>
      </Surface>
    </Tilt>
  );
}
