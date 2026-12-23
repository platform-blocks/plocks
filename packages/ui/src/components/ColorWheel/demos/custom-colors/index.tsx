import { ColorWheel } from '@plocks/ui';

const COLORS = ['#e03131', '#f08c00', '#2f9e44', '#1971c2', '#9c36b5', '#c2255c'];

export function Demo() {
  return (
    <ColorWheel
      colors={COLORS}
      step={360 / COLORS.length}
      defaultValue={120}
      aria-label="Brand color"
      valueText={(hue) => `Color ${Math.round(hue / (360 / COLORS.length)) + 1} of ${COLORS.length}`}
    />
  );
}
