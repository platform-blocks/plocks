import { Surface, Text, Tilt } from '@plocks/ui';

export function Demo() {
  return (
    <Tilt withGlare radius="lg" scale={1.05} maxRotate={20}>
      <Surface w={240} h={150} p="lg" bg="primary">
        <Text fw="semibold" c="white">Glare and scale</Text>
      </Surface>
    </Tilt>
  );
}
