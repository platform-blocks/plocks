import { Surface, Text, Tilt } from '@plocks/ui';

export function Demo() {
  return (
    <Tilt>
      <Surface w={240} h={150} p="lg" radius="lg" withBorder>
        <Text fw="semibold">Move the pointer over me</Text>
      </Surface>
    </Tilt>
  );
}
