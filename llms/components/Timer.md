# Timer

Timer shows a countdown or stopwatch readout driven by `useTimer`, with compound segments, separators and controls for custom layouts.

## Metadata

- Import: `import { Timer } from '@plocks/ui';`
- Since: 0.5.0
- Tags: timer, countdown, stopwatch, time, clock
- Docs: https://plocks.dev/components/Timer
- Source: https://github.com/platform-blocks/plocks/tree/main/packages/ui/src/components/Timer

## Props

- `timer`: UseTimerReturn — A `useTimer()` instance owned by the parent, which can then start, pause and read the timer itself. When set, the component does not run a timer of its own: `startMs`, `autoStart` and `interval` are ignored (give them to your `useTimer` call), and `onComplete` still fires when that timer completes.
- `format`: 'auto' | 'hh:mm:ss' | 'mm:ss' | 'mm:ss.cs' = 'auto' — Layout of the default readout (ignored when `children` are given).
- `animate`: boolean = false — Roll each digit to its new value through `RollingNumber`. Snaps under a reduced-motion preference.
- `children`: React.ReactNode — A custom layout built from `Timer.Segment`, `Timer.Separator` and `Timer.Control`. Without children the default readout renders in a row; with children the root adds no layout of its own.
- `accessibilityLabel`: string | ((timer: TimerContextValue) => string) — Screen-reader label: a string, or a function of the timer for a translated one. Defaults to an English phrase such as "1 minute 30 seconds remaining". It is never announced on its own tick by tick.
- `completeLabel`: string = 'Timer complete' (i18n key `plocks.timer_complete`) — Announced once to screen readers when a countdown completes. Pass `''` to stay silent.
- `textStyle`: StyleProp<TextStyle> — Style applied to every segment and separator glyph.
- `w`: DimensionProp — Width
- `h`: DimensionProp — Height
- `miw`: DimensionProp — Minimum width
- `maw`: DimensionProp — Maximum width
- `mih`: DimensionProp — Minimum height
- `mah`: DimensionProp — Maximum height
- `bg`: ThemeColor — Background: a `theme.backgrounds` token (`'surface'`, `'subtle'`, `'elevated'`…), a palette name (its subtle tint), `'primary.5'` shade syntax, or any CSS color.
- `opacity`: number — Opacity, `0`–`1`

Plus the `Text` props (`size` `c` `fw` `ta` `lh` `lts` `tt` `fs` `td` `ff`): https://plocks.dev/llms/components/Text.md

Also accepts the shared props — base (`style` `testID`), spacing (`m` `mt` `mr` `mb` `ml` `mx` `my` `p` `pt` `pr` `pb` `pl` `px` `py`), visibility (`lightHidden` `darkHidden` `hiddenFrom` `visibleFrom`): https://plocks.dev/llms/guides/shared-props.md

## Sub-components

`import { TimerSegment, TimerSeparator, TimerControl } from '@plocks/ui';`

### TimerSegment

- `type` (required): 'hours' | 'minutes' | 'seconds' | 'milliseconds' | 'centiseconds' — Which part of the time to show. `hours` is not wrapped at 24; `centiseconds` is 0 to 99.
- `pad`: number = 2 (3 for `milliseconds`) — Minimum number of digits, padded with leading zeros.
- `w`: DimensionProp — Width
- `h`: DimensionProp — Height
- `miw`: DimensionProp — Minimum width
- `maw`: DimensionProp — Maximum width
- `mih`: DimensionProp — Minimum height
- `mah`: DimensionProp — Maximum height
- `bg`: ThemeColor — Background: a `theme.backgrounds` token (`'surface'`, `'subtle'`, `'elevated'`…), a palette name (its subtle tint), `'primary.5'` shade syntax, or any CSS color.
- `opacity`: number — Opacity, `0`–`1`

Plus the `Text` props (`variant` `textRole` `size` `c` `fw` `ta` `lh` `lts` `tt` `fs` `td` `ff` `stroke` `flex` `shrink` `position` `top` `right` `bottom` `left` `as` `selectable` `onPress` `onLayout` `numberOfLines` `ellipsizeMode` `id` `nativeID`): https://plocks.dev/llms/components/Text.md

Also accepts the shared props — base (`style` `testID`), spacing (`m` `mt` `mr` `mb` `ml` `mx` `my` `p` `pt` `pr` `pb` `pl` `px` `py`), visibility (`lightHidden` `darkHidden` `hiddenFrom` `visibleFrom`): https://plocks.dev/llms/guides/shared-props.md

### TimerSeparator

- `children`: React.ReactNode = ':' — The separator glyph.
- `w`: DimensionProp — Width
- `h`: DimensionProp — Height
- `miw`: DimensionProp — Minimum width
- `maw`: DimensionProp — Maximum width
- `mih`: DimensionProp — Minimum height
- `mah`: DimensionProp — Maximum height
- `bg`: ThemeColor — Background: a `theme.backgrounds` token (`'surface'`, `'subtle'`, `'elevated'`…), a palette name (its subtle tint), `'primary.5'` shade syntax, or any CSS color.
- `opacity`: number — Opacity, `0`–`1`

Plus the `Text` props (`variant` `textRole` `size` `c` `fw` `ta` `lh` `lts` `tt` `fs` `td` `ff` `stroke` `flex` `shrink` `position` `top` `right` `bottom` `left` `as` `selectable` `onPress` `onLayout` `numberOfLines` `ellipsizeMode` `id` `nativeID`): https://plocks.dev/llms/components/Text.md

Also accepts the shared props — base (`style` `testID`), spacing (`m` `mt` `mr` `mb` `ml` `mx` `my` `p` `pt` `pr` `pb` `pl` `px` `py`), visibility (`lightHidden` `darkHidden` `hiddenFrom` `visibleFrom`): https://plocks.dev/llms/guides/shared-props.md

### TimerControl

- `action` (required): 'start' | 'pause' | 'resume' | 'restart' | 'reset' | 'toggle' — What pressing the control does. `toggle` pauses a running timer and starts or resumes it otherwise. The control is disabled while its action does not apply: `start` while running, `pause` unless running, `resume` unless paused, `reset` while idle.
- `children`: React.ReactElement — A single pressable element (anything taking `onPress` and `disabled`) to use instead of the default Button. Its own `onPress` runs first. The other Button props on `Timer.Control` only apply to the default Button.
- `w`: DimensionProp — Width
- `h`: DimensionProp — Height
- `miw`: DimensionProp — Minimum width
- `maw`: DimensionProp — Maximum width
- `mih`: DimensionProp — Minimum height
- `mah`: DimensionProp — Maximum height
- `bg`: ThemeColor — Background: a `theme.backgrounds` token (`'surface'`, `'subtle'`, `'elevated'`…), a palette name (its subtle tint), `'primary.5'` shade syntax, or any CSS color.
- `opacity`: number — Opacity, `0`–`1`
- `styles`: StylesProp<Slot, Props> — Style overrides for the component's named parts. Applied after the component's own styles, and after `theme.components[name].styles`.

Plus the `Button` props (`onPressIn` `onPressOut` `onHoverIn` `onHoverOut` `onLongPress` `onLayout` `variant` `color` `size` `disabled` `loading` `loadingTitle` `fullWidth` `flex` `textColor` `icon` `startSection` `endSection` `tooltip` `transitionDuration` `accessibilityLabel` `accessibilityHint` `labelProps`): https://plocks.dev/llms/components/Button.md

Also accepts the shared props — base (`style` `testID`), spacing (`m` `mt` `mr` `mb` `ml` `mx` `my` `p` `pt` `pr` `pb` `pl` `px` `py`), `radius`, `shadow`, visibility (`lightHidden` `darkHidden` `hiddenFrom` `visibleFrom`): https://plocks.dev/llms/guides/shared-props.md

### Timer.Control

- `action` (required): 'start' | 'pause' | 'resume' | 'restart' | 'reset' | 'toggle' — What pressing the control does. `toggle` pauses a running timer and starts or resumes it otherwise. The control is disabled while its action does not apply: `start` while running, `pause` unless running, `resume` unless paused, `reset` while idle.
- `children`: React.ReactElement — A single pressable element (anything taking `onPress` and `disabled`) to use instead of the default Button. Its own `onPress` runs first. The other Button props on `Timer.Control` only apply to the default Button.
- `w`: DimensionProp — Width
- `h`: DimensionProp — Height
- `miw`: DimensionProp — Minimum width
- `maw`: DimensionProp — Maximum width
- `mih`: DimensionProp — Minimum height
- `mah`: DimensionProp — Maximum height
- `bg`: ThemeColor — Background: a `theme.backgrounds` token (`'surface'`, `'subtle'`, `'elevated'`…), a palette name (its subtle tint), `'primary.5'` shade syntax, or any CSS color.
- `opacity`: number — Opacity, `0`–`1`
- `styles`: StylesProp<Slot, Props> — Style overrides for the component's named parts. Applied after the component's own styles, and after `theme.components[name].styles`.

Plus the `Button` props (`onPressIn` `onPressOut` `onHoverIn` `onHoverOut` `onLongPress` `onLayout` `variant` `color` `size` `disabled` `loading` `loadingTitle` `fullWidth` `flex` `textColor` `icon` `startSection` `endSection` `tooltip` `transitionDuration` `accessibilityLabel` `accessibilityHint` `labelProps`): https://plocks.dev/llms/components/Button.md

Also accepts the shared props — base (`style` `testID`), spacing (`m` `mt` `mr` `mb` `ml` `mx` `my` `p` `pt` `pr` `pb` `pl` `px` `py`), `radius`, `shadow`, visibility (`lightHidden` `darkHidden` `hiddenFrom` `visibleFrom`): https://plocks.dev/llms/guides/shared-props.md

### Timer.Segment

- `type` (required): 'hours' | 'minutes' | 'seconds' | 'milliseconds' | 'centiseconds' — Which part of the time to show. `hours` is not wrapped at 24; `centiseconds` is 0 to 99.
- `pad`: number = 2 (3 for `milliseconds`) — Minimum number of digits, padded with leading zeros.
- `w`: DimensionProp — Width
- `h`: DimensionProp — Height
- `miw`: DimensionProp — Minimum width
- `maw`: DimensionProp — Maximum width
- `mih`: DimensionProp — Minimum height
- `mah`: DimensionProp — Maximum height
- `bg`: ThemeColor — Background: a `theme.backgrounds` token (`'surface'`, `'subtle'`, `'elevated'`…), a palette name (its subtle tint), `'primary.5'` shade syntax, or any CSS color.
- `opacity`: number — Opacity, `0`–`1`

Plus the `Text` props (`variant` `textRole` `size` `c` `fw` `ta` `lh` `lts` `tt` `fs` `td` `ff` `stroke` `flex` `shrink` `position` `top` `right` `bottom` `left` `as` `selectable` `onPress` `onLayout` `numberOfLines` `ellipsizeMode` `id` `nativeID`): https://plocks.dev/llms/components/Text.md

Also accepts the shared props — base (`style` `testID`), spacing (`m` `mt` `mr` `mb` `ml` `mx` `my` `p` `pt` `pr` `pb` `pl` `px` `py`), visibility (`lightHidden` `darkHidden` `hiddenFrom` `visibleFrom`): https://plocks.dev/llms/guides/shared-props.md

### Timer.Separator

- `children`: React.ReactNode = ':' — The separator glyph.
- `w`: DimensionProp — Width
- `h`: DimensionProp — Height
- `miw`: DimensionProp — Minimum width
- `maw`: DimensionProp — Maximum width
- `mih`: DimensionProp — Minimum height
- `mah`: DimensionProp — Maximum height
- `bg`: ThemeColor — Background: a `theme.backgrounds` token (`'surface'`, `'subtle'`, `'elevated'`…), a palette name (its subtle tint), `'primary.5'` shade syntax, or any CSS color.
- `opacity`: number — Opacity, `0`–`1`

Plus the `Text` props (`variant` `textRole` `size` `c` `fw` `ta` `lh` `lts` `tt` `fs` `td` `ff` `stroke` `flex` `shrink` `position` `top` `right` `bottom` `left` `as` `selectable` `onPress` `onLayout` `numberOfLines` `ellipsizeMode` `id` `nativeID`): https://plocks.dev/llms/components/Text.md

Also accepts the shared props — base (`style` `testID`), spacing (`m` `mt` `mr` `mb` `ml` `mx` `my` `p` `pt` `pr` `pb` `pl` `px` `py`), visibility (`lightHidden` `darkHidden` `hiddenFrom` `visibleFrom`): https://plocks.dev/llms/guides/shared-props.md

## Related hooks

- `useTimerContext(): TimerContextValue` — The timer of the nearest `Timer`: everything `useTimer` returns, plus `countdown` and `duration`.

## Types

```ts
export interface TimerContextValue extends UseTimerReturn {
  /** Whether the timer counts down. */
  countdown: boolean;
  /** A countdown's full duration in ms; 0 for a stopwatch. */
  duration: number;
}
```

## Examples

### Countdown

A 90-second countdown that starts on mount. Without children the timer renders an `MM:SS` readout in tabular figures.

```tsx
import { Timer } from '@plocks/ui';

export function Demo() {
  return <Timer countdown startMs={90_000} autoStart size={48} fw="700" />;
}
```

### Stopwatch with controls

A stopwatch counting centiseconds. `Timer.Control` binds a button to a timer action and disables it while the action does not apply.

```tsx
import { Block, Row, Timer } from '@plocks/ui';

export function Demo() {
  return (
    <Timer interval={10}>
      <Block gap="md" align="flex-start">
        <Row>
          <Timer.Segment type="minutes" size={40} fw="700" />
          <Timer.Separator size={40} fw="700" />
          <Timer.Segment type="seconds" size={40} fw="700" />
          <Timer.Separator size={40} fw="700" c="muted">.</Timer.Separator>
          <Timer.Segment type="centiseconds" size={40} fw="700" c="muted" />
        </Row>
        <Row gap="sm">
          <Timer.Control action="toggle" />
          <Timer.Control action="reset" variant="ghost" />
        </Row>
      </Block>
    </Timer>
  );
}
```

### Segments with labels

A custom layout built from `Timer.Segment`. Typography set on the Timer applies to every segment inside it.

```tsx
import { Column, Row, Text, Timer } from '@plocks/ui';
import type { TimerSegmentType } from '@plocks/ui';

const UNITS: { type: TimerSegmentType; label: string }[] = [
  { type: 'hours', label: 'Hours' },
  { type: 'minutes', label: 'Minutes' },
  { type: 'seconds', label: 'Seconds' },
];

export function Demo() {
  return (
    <Timer countdown startMs={5_400_000} autoStart size={36} fw="700">
      <Row gap="lg">
        {UNITS.map(({ type, label }) => (
          <Column key={type} align="center" gap="xs">
            <Timer.Segment type={type} />
            <Text size="xs" c="muted" tt="uppercase" lts={1}>{label}</Text>
          </Column>
        ))}
      </Row>
    </Timer>
  );
}
```

### Controlled by the parent

The parent owns the timer with `useTimer` and passes it in, so buttons outside the Timer can drive it. `animate` rolls each digit to its new value.

```tsx
import { Block, Button, Row, Timer, useTimer } from '@plocks/ui';

export function Demo() {
  const timer = useTimer({ countdown: true, startMs: 30_000 });
  const running = timer.status === 'running';

  return (
    <Block gap="md" align="flex-start">
      <Timer timer={timer} size={40} fw="700" animate />
      <Row gap="sm">
        <Button onPress={running ? timer.pause : timer.start}>{running ? 'Pause' : 'Start'}</Button>
        <Button variant="outline" onPress={timer.restart}>Restart</Button>
      </Row>
    </Block>
  );
}
```
