import { Surface, Text, Tilt } from '@plocks/ui';

export function Demo() {
  return (
    <Tilt gyroscope trackWindow withGlare radius="lg">
      <Surface w={240} h={150} p="lg" withBorder>
        <Text fw="semibold">Tilt your device</Text>
      </Surface>
    </Tilt>
  );
}
