import { useState } from 'react';
import { ColorSwatch, ColorWheel, Flex, Text, hueToColor } from '@plocks/ui';

export function Demo() {
  const [hue, setHue] = useState(150);

  return (
    <ColorWheel value={hue} onChange={setHue} aria-label="Accent hue">
      <Flex direction="column" align="center" gap="xs">
        <ColorSwatch color={hueToColor(hue)} size={48} />
        <Text size="sm" c="muted">{`${Math.round(hue)}°`}</Text>
      </Flex>
    </ColorWheel>
  );
}
