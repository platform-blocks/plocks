# Tilt

Tilt rotates its content in 3D toward the pointer or with the device, with optional glare and parallax layers.

## Metadata

- Import: `import { Tilt } from '@plocks/ui';`
- Since: 0.5.0
- Tags: tilt, 3d, parallax, hover, glare, gyroscope, animation
- Docs: https://plocks.dev/components/Tilt
- Source: https://github.com/platform-blocks/plocks/tree/main/packages/ui/src/components/Tilt

## Props

- `maxRotate`: number = 15 — Rotation, in degrees, when the pointer is at an edge. @default 15
- `perspective`: number = 800 — Distance of the viewer from the surface, in px. Smaller values exaggerate the 3D effect. @default 800
- `scale`: number = 1 — Scale of the surface while the pointer is over it (`1.05` grows it by 5%). @default 1
- `withGlare`: boolean = false — Add a light reflection that moves with the tilt. Clips the content to the surface. @default false
- `glareColor`: string = white — Color of the glare. @default white
- `glareOpacity`: number = 0.35 — Opacity of the glare at full tilt, 0 to 1. @default 0.35
- `trackWindow`: boolean = false — Follow the pointer across the whole window instead of over the element (web; see `useTilt`). @default false
- `gyroscope`: boolean = false — Also follow the device's orientation: `deviceorientation` on web, the optional `expo-sensors` package on iOS and Android (pointer-only without it).
- `reset`: boolean = true — Return to rest when the pointer leaves. @default true
- `radius`: RadiusInput — Corner radius of the tilting surface (a theme token or px). Clips the content to it.
- `disabled`: boolean = false — Render flat and stop tracking. @default false
- `onTiltChange`: (values: UseTiltValues) => void — Called with the normalized pointer position (`roll` and `tilt`, −1…1) on every change.
- `surfaceStyle`: ViewStyle — Style of the tilting surface (the root `style` goes on the static hit area around it).
- `children`: React.ReactNode — The content that tilts.
- `w`: DimensionProp — Width
- `h`: DimensionProp — Height
- `miw`: DimensionProp — Minimum width
- `maw`: DimensionProp — Maximum width
- `mih`: DimensionProp — Minimum height
- `mah`: DimensionProp — Maximum height
- `bg`: ThemeColor — Background: a `theme.backgrounds` token (`'surface'`, `'subtle'`, `'elevated'`…), a palette name (its subtle tint), `'primary.5'` shade syntax, or any CSS color.
- `opacity`: number — Opacity, `0`–`1`

Also accepts the shared props — base (`style` `testID`), spacing (`m` `mt` `mr` `mb` `ml` `mx` `my` `p` `pt` `pr` `pb` `pl` `px` `py`), visibility (`lightHidden` `darkHidden` `hiddenFrom` `visibleFrom`): https://plocks.dev/llms/guides/shared-props.md

## Sub-components

`import { TiltLayer } from '@plocks/ui';`

### TiltLayer

- `depth`: number = 0 — How far the layer appears to float above the surface, in px. The layer slides toward the pointer by `depth × sin(maxRotate)` at full tilt, which is what a point that high above a rotating plane does. Negative values sink it below the surface (it slides the other way).
- `shift`: number | { x?: number; y?: number } = 0 — Extra travel at full tilt, in px, on top of `depth`: one number for both axes or `{ x, y }`. Negative values move against the pointer.
- `children`: React.ReactNode — The layer's content.
- `w`: DimensionProp — Width
- `h`: DimensionProp — Height
- `miw`: DimensionProp — Minimum width
- `maw`: DimensionProp — Maximum width
- `mih`: DimensionProp — Minimum height
- `mah`: DimensionProp — Maximum height
- `bg`: ThemeColor — Background: a `theme.backgrounds` token (`'surface'`, `'subtle'`, `'elevated'`…), a palette name (its subtle tint), `'primary.5'` shade syntax, or any CSS color.
- `opacity`: number — Opacity, `0`–`1`

Also accepts the shared props — base (`style` `testID`), spacing (`m` `mt` `mr` `mb` `ml` `mx` `my` `p` `pt` `pr` `pb` `pl` `px` `py`), visibility (`lightHidden` `darkHidden` `hiddenFrom` `visibleFrom`): https://plocks.dev/llms/guides/shared-props.md

### Tilt.Layer

- `depth`: number = 0 — How far the layer appears to float above the surface, in px. The layer slides toward the pointer by `depth × sin(maxRotate)` at full tilt, which is what a point that high above a rotating plane does. Negative values sink it below the surface (it slides the other way).
- `shift`: number | { x?: number; y?: number } = 0 — Extra travel at full tilt, in px, on top of `depth`: one number for both axes or `{ x, y }`. Negative values move against the pointer.
- `children`: React.ReactNode — The layer's content.
- `w`: DimensionProp — Width
- `h`: DimensionProp — Height
- `miw`: DimensionProp — Minimum width
- `maw`: DimensionProp — Maximum width
- `mih`: DimensionProp — Minimum height
- `mah`: DimensionProp — Maximum height
- `bg`: ThemeColor — Background: a `theme.backgrounds` token (`'surface'`, `'subtle'`, `'elevated'`…), a palette name (its subtle tint), `'primary.5'` shade syntax, or any CSS color.
- `opacity`: number — Opacity, `0`–`1`

Also accepts the shared props — base (`style` `testID`), spacing (`m` `mt` `mr` `mb` `ml` `mx` `my` `p` `pt` `pr` `pb` `pl` `px` `py`), visibility (`lightHidden` `darkHidden` `hiddenFrom` `visibleFrom`): https://plocks.dev/llms/guides/shared-props.md

## Examples

### Basics

The content rotates toward the pointer (or the touch) and settles back when it leaves. `maxRotate` and `perspective` set how strong the effect is.

```tsx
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
```

### Glare and scale

`withGlare` adds a reflection that follows the tilt, clipped to `radius`. `scale` grows the surface while the pointer is over it.

```tsx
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
```

### Parallax layers

`Tilt.Layer` slides its children with the tilt. A larger `depth` floats the layer higher above the surface, so it travels further; `shift` adds a fixed number of pixels.

```tsx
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
```

### Gyroscope and window tracking

`gyroscope` follows the device's orientation (on iOS and Android it needs the optional `expo-sensors` package) and `trackWindow` follows the pointer anywhere in the window.

```tsx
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
```
