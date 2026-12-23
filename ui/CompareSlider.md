# CompareSlider

CompareSlider overlays two pieces of content and reveals one over the other with a draggable divider.

## Metadata

- Import: `import { CompareSlider } from '@plocks/ui';`
- Since: 0.5.0
- Tags: compare, before-after, slider, image, reveal
- Docs: https://plocks.dev/components/CompareSlider
- Source: https://github.com/platform-blocks/plocks/tree/main/packages/ui/src/components/CompareSlider

## Props

- `before` (required): ReactNode — Content shown on the leading side of the divider (left in LTR, right in RTL, top when vertical). Any node works, not only images.
- `after` (required): ReactNode — Content shown on the trailing side of the divider.
- `value`: number — Controlled divider position, `0`–`100` (percent of the container from its leading edge).
- `defaultValue`: number = 50 — Initial divider position while uncontrolled.
- `onChange`: (value: number) => void — Called with every new position while dragging, hovering or using the keyboard.
- `onChangeEnd`: (value: number) => void — Called when a drag is released, the pointer leaves (`trackOnHover`) or after each keyboard step.
- `orientation`: 'horizontal' | 'vertical' = 'horizontal' — Axis the divider moves along. `'vertical'` reveals top to bottom.
- `handle`: ReactNode | ((state: CompareSliderHandleState) => ReactNode) — Custom handle: a node, or a function of the current state.
- `withHandle`: boolean = true — Show the grab handle on the divider. The divider stays draggable and keyboard-focusable without it.
- `dividerColor`: string — Divider line color: a palette token (`'primary'`), `'primary.6'` shade syntax or any CSS color. Defaults to the theme surface color.
- `dividerWidth`: number = 2 — Divider line thickness in px. `0` hides the line.
- `trackOnHover`: boolean = false — Web: the divider follows the pointer while it hovers the component, with no press needed. Ignored on native, where there is no hover.
- `disabled`: boolean = false — Disable dragging, hover tracking and keyboard control.
- `step`: number = 1 — Arrow-key step, in percent. Shift+arrow moves ten steps.
- `largeStep`: number = 10 — PageUp / PageDown step, in percent.
- `radius`: RadiusValue — Corner radius: size token, px number, `'none'` or `'full'`.
- `accessibilityLabel`: string = 'Comparison slider' — Accessible name of the slider.
- `aria-label`: string — Accessible name of the slider (alias of `accessibilityLabel`).
- `style`: StyleProp<ViewStyle> — Style for the root container.
- `testID`: string
- `w`: DimensionProp — Width
- `h`: DimensionProp — Height
- `miw`: DimensionProp — Minimum width
- `maw`: DimensionProp — Maximum width
- `mih`: DimensionProp — Minimum height
- `mah`: DimensionProp — Maximum height
- `bg`: ThemeColor — Background: a `theme.backgrounds` token (`'surface'`, `'subtle'`, `'elevated'`…), a palette name (its subtle tint), `'primary.5'` shade syntax, or any CSS color.
- `opacity`: number — Opacity, `0`–`1`

Also accepts the shared props — spacing (`m` `mt` `mr` `mb` `ml` `mx` `my` `p` `pt` `pr` `pb` `pl` `px` `py`): https://plocks.dev/llms/guides/shared-props.md

## Types

```ts
export interface CompareSliderHandleState {
  /** Divider position, `0`–`100`. */
  value: number;
  /** Axis the divider moves along. */
  orientation: CompareSliderOrientation;
  /** `true` while the divider is being dragged. */
  dragging: boolean;
  /** `true` while the handle has keyboard focus (web). */
  focused: boolean;
  /** `true` when the control is disabled. */
  disabled: boolean;
}
```

## Examples

### Basics

Drag the divider, or press anywhere, to reveal more of the `before` layer over the `after` layer.

```tsx
import { CompareSlider, Image } from '@plocks/ui';

export function Demo() {
  return (
    <CompareSlider
      w={320}
      h={200}
      radius="md"
      aria-label="Mountains compared with desert"
      before={<Image src={require('../../../../assets/images/scene-mountains.png')} alt="Mountains" w={320} h={200} />}
      after={<Image src={require('../../../../assets/images/scene-desert.png')} alt="Desert" w={320} h={200} />}
    />
  );
}
```

### Vertical

`orientation="vertical"` reveals from top to bottom.

```tsx
import { CompareSlider, Image } from '@plocks/ui';

export function Demo() {
  return (
    <CompareSlider
      orientation="vertical"
      defaultValue={40}
      w={320}
      h={200}
      radius="md"
      aria-label="Aurora compared with lake"
      before={<Image src={require('../../../../assets/images/scene-aurora.png')} alt="Aurora" w={320} h={200} />}
      after={<Image src={require('../../../../assets/images/scene-lake.png')} alt="Lake" w={320} h={200} />}
    />
  );
}
```

### Custom handle

`handle` accepts a node or a function of the slider state, and the layers can be any content, not only images.

```tsx
import { Badge, CompareSlider, Flex, Text } from '@plocks/ui';

export function Demo() {
  return (
    <CompareSlider
      w={320}
      h={140}
      radius="md"
      dividerColor="primary"
      dividerWidth={3}
      aria-label="Draft compared with published"
      handle={({ value }) => <Badge>{`${Math.round(value)}%`}</Badge>}
      before={
        <Flex w={320} h={140} align="center" justify="center" bg="subtle">
          <Text fw="bold" c="muted">Draft</Text>
        </Flex>
      }
      after={
        <Flex w={320} h={140} align="center" justify="center" bg="primary">
          <Text fw="bold">Published</Text>
        </Flex>
      }
    />
  );
}
```

### Track on hover

With `trackOnHover` the divider follows the pointer on web without pressing. Touch devices keep the drag.

```tsx
import { CompareSlider, Image } from '@plocks/ui';

export function Demo() {
  return (
    <CompareSlider
      trackOnHover
      withHandle={false}
      w={320}
      h={200}
      radius="md"
      aria-label="Forest compared with meadow"
      before={<Image src={require('../../../../assets/images/scene-forest.png')} alt="Forest" w={320} h={200} />}
      after={<Image src={require('../../../../assets/images/scene-meadow.png')} alt="Meadow" w={320} h={200} />}
    />
  );
}
```
