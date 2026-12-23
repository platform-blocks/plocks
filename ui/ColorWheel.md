# ColorWheel

ColorWheel selects a hue by dragging around a circular color ring.

## Metadata

- Import: `import { ColorWheel } from '@plocks/ui';`
- Since: 0.5.0
- Tags: color, hue, wheel, picker, ring
- Docs: https://plocks.dev/components/ColorWheel
- Source: https://github.com/platform-blocks/plocks/tree/main/packages/ui/src/components/ColorWheel

## Props

- `value`: number — Controlled hue in degrees, `0`–`360` (0 is red, at 12 o'clock; values grow clockwise).
- `defaultValue`: number = 0 — Initial hue while uncontrolled.
- `onChange`: (hue: number) => void — Called with every new hue while dragging or using the keyboard.
- `onChangeEnd`: (hue: number) => void — Called when a drag is released and after each keyboard step.
- `size`: number = 200 — Outer diameter in px.
- `thickness`: number = 24 — Ring thickness in px.
- `thumbSize`: number — Thumb diameter in px. Defaults to the ring thickness plus 8.
- `withThumb`: boolean = true — Show the thumb that marks the selected hue.
- `colors`: string[] — Custom ring stops, spaced evenly clockwise from 12 o'clock and blended into each other. Any color the platform understands. Defaults to the full hue spectrum at `saturation` / `lightness`.
- `saturation`: number = 100 — Saturation of the default hue ring, `0`–`100`.
- `lightness`: number = 50 — Lightness of the default hue ring, `0`–`100`.
- `step`: number = 1 — Arrow-key step in degrees. Dragging snaps to it too.
- `largeStep`: number = 30 — Shift+arrow and PageUp / PageDown step in degrees.
- `disabled`: boolean = false — Disable dragging and keyboard control.
- `children`: ReactNode — Rendered in the center of the ring (a swatch, a readout…).
- `accessibilityLabel`: string = 'Hue' — Accessible name of the wheel.
- `aria-label`: string — Accessible name of the wheel (alias of `accessibilityLabel`).
- `valueText`: (hue: number) => string — Spoken value for a hue. Defaults to the rounded angle, e.g. `"210°"`.
- `style`: StyleProp<ViewStyle> — Style for the root container.
- `testID`: string

Also accepts the shared props — spacing (`m` `mt` `mr` `mb` `ml` `mx` `my` `p` `pt` `pr` `pb` `pl` `px` `py`): https://plocks.dev/llms/guides/shared-props.md

## Examples

### Basics

Drag around the ring to pick a hue. The value is the angle in degrees, clockwise from the top.

```tsx
import { ColorWheel } from '@plocks/ui';

export function Demo() {
  return <ColorWheel defaultValue={210} aria-label="Hue" />;
}
```

### Center content

Children render in the middle of the ring. `hueToColor` turns the hue into a color string for a swatch or a readout.

```tsx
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
```

### Custom colors

`colors` replaces the spectrum with your own stops, blended around the ring. A matching `step` makes the thumb snap to each stop.

```tsx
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
```

### Size and thickness

`size`, `thickness` and `thumbSize` set the geometry; `saturation` and `lightness` tune the default spectrum.

```tsx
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
```
