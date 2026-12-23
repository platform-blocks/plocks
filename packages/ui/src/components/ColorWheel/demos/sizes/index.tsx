import { ColorWheel, Flex } from '@plocks/ui';

export function Demo() {
  return (
    <Flex align="center" gap="lg" wrap="wrap">
      <ColorWheel size={96} thickness={10} defaultValue={30} aria-label="Small hue" />
      <ColorWheel size={140} thickness={36} thumbSize={20} lightness={65} defaultValue={200} aria-label="Pastel hue" />
      <ColorWheel size={140} thickness={16} saturation={50} lightness={40} defaultValue={300} aria-label="Muted hue" />
    </Flex>
  );
}
