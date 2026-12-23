# Stat

Stat shows a dashboard metric with its label, value, trend and description.

## Metadata

- Import: `import { Stat } from '@plocks/ui';`
- Since: 0.5.0
- Tags: stat, metric, kpi, dashboard, trend, number
- Docs: https://plocks.dev/components/Stat
- Source: https://github.com/platform-blocks/plocks/tree/main/packages/ui/src/components/Stat

## Props

- `label`: React.ReactNode — What the metric measures ("Revenue").
- `value`: number | string — The metric. A number is formatted with `decimalScale`, `fixedDecimalScale` and `thousandSeparator`; a string is rendered as given.
- `diff`: number — Change against the previous period, in percent. Positive renders an up arrow in the success color, negative a down arrow in the error color, zero a neutral value.
- `diffLabel`: React.ReactNode — Text after the diff ("vs last month").
- `diffFormat`: (diff: number) => string = (diff) => `${Math.abs(diff)}%` (up to two decimals) — Formats the diff. Receives the signed diff; the arrow already shows the direction. @default (diff) => `${Math.abs(diff)}%` (up to two decimals)
- `invertDiff`: boolean = false — Treat a negative diff as the good direction (error rate, churn, latency): down is colored as success and up as error.
- `icon`: React.ReactNode — Icon or other decoration shown beside the label.
- `description`: React.ReactNode — Supporting text under the value.
- `loading`: boolean = false — Render `Skeleton` placeholders sized like the content instead of the content. Compound parts inside the stat follow it too.
- `size`: 'sm' | 'md' | 'lg' = 'md' — Scale of the label, value and supporting text. @default 'md'
- `align`: 'start' | 'center' | 'end' = 'start' — Horizontal arrangement of the content. @default 'start'
- `accessibilityLabel`: string — What a screen reader announces for the stat. Defaults to a sentence built from the props — "Revenue: $1,234, up 12% vs last month" — when `label` or `value` is set.
- `children`: React.ReactNode — Compound parts or other content, rendered after the props-based content.
- `w`: DimensionProp — Width
- `h`: DimensionProp — Height
- `miw`: DimensionProp — Minimum width
- `maw`: DimensionProp — Maximum width
- `mih`: DimensionProp — Minimum height
- `mah`: DimensionProp — Maximum height
- `bg`: ThemeColor — Background: a `theme.backgrounds` token (`'surface'`, `'subtle'`, `'elevated'`…), a palette name (its subtle tint), `'primary.5'` shade syntax, or any CSS color.
- `opacity`: number — Opacity, `0`–`1`
- `prefix`: string = '' — Static text rendered before the value (e.g. `"$"`).
- `suffix`: string = '' — Static text rendered after the value (e.g. `" ms"`).
- `animate`: boolean = false — Roll the digits to their new positions when a numeric value changes (rendered through `RollingNumber`, which honours reduced motion). Ignored for string values.
- `decimalScale`: number — Number of decimal places to render. Omit to keep the value's own precision.
- `fixedDecimalScale`: boolean — Pad the decimal part with zeros up to `decimalScale`.
- `thousandSeparator`: boolean | string — `true` for `,`, or an explicit separator string.

Also accepts the shared props — base (`style` `testID`), spacing (`m` `mt` `mr` `mb` `ml` `mx` `my` `p` `pt` `pr` `pb` `pl` `px` `py`), visibility (`lightHidden` `darkHidden` `hiddenFrom` `visibleFrom`): https://plocks.dev/llms/guides/shared-props.md

## Sub-components

`import { StatLabel, StatValue, StatDiff, StatDescription, StatCountdown } from '@plocks/ui';`

### StatLabel

- `children`: React.ReactNode
- `w`: DimensionProp — Width
- `h`: DimensionProp — Height
- `miw`: DimensionProp — Minimum width
- `maw`: DimensionProp — Maximum width
- `mih`: DimensionProp — Minimum height
- `mah`: DimensionProp — Maximum height
- `bg`: ThemeColor — Background: a `theme.backgrounds` token (`'surface'`, `'subtle'`, `'elevated'`…), a palette name (its subtle tint), `'primary.5'` shade syntax, or any CSS color.
- `opacity`: number — Opacity, `0`–`1`

Also accepts the shared props — base (`style` `testID`), spacing (`m` `mt` `mr` `mb` `ml` `mx` `my` `p` `pt` `pr` `pb` `pl` `px` `py`), visibility (`lightHidden` `darkHidden` `hiddenFrom` `visibleFrom`): https://plocks.dev/llms/guides/shared-props.md

### StatValue

- `value`: number | string — The metric. Numbers are formatted; strings render as given. `children` is used when omitted.
- `children`: React.ReactNode — Custom value content, used when `value` is omitted.
- `w`: DimensionProp — Width
- `h`: DimensionProp — Height
- `miw`: DimensionProp — Minimum width
- `maw`: DimensionProp — Maximum width
- `mih`: DimensionProp — Minimum height
- `mah`: DimensionProp — Maximum height
- `bg`: ThemeColor — Background: a `theme.backgrounds` token (`'surface'`, `'subtle'`, `'elevated'`…), a palette name (its subtle tint), `'primary.5'` shade syntax, or any CSS color.
- `opacity`: number — Opacity, `0`–`1`
- `prefix`: string — Static text rendered before the value (e.g. `"$"`).
- `suffix`: string — Static text rendered after the value (e.g. `" ms"`).
- `animate`: boolean = false — Roll the digits to their new positions when a numeric value changes (rendered through `RollingNumber`, which honours reduced motion). Ignored for string values.
- `decimalScale`: number — Number of decimal places to render. Omit to keep the value's own precision.
- `fixedDecimalScale`: boolean — Pad the decimal part with zeros up to `decimalScale`.
- `thousandSeparator`: boolean | string — `true` for `,`, or an explicit separator string.

Also accepts the shared props — base (`style` `testID`), spacing (`m` `mt` `mr` `mb` `ml` `mx` `my` `p` `pt` `pr` `pb` `pl` `px` `py`), visibility (`lightHidden` `darkHidden` `hiddenFrom` `visibleFrom`): https://plocks.dev/llms/guides/shared-props.md

### StatDiff

- `value` (required): number — Change in percent; its sign picks the arrow and color.
- `label`: React.ReactNode — Text after the diff ("vs last month").
- `format`: (diff: number) => string = (diff) => `${Math.abs(diff)}%` (up to two decimals) — Formats the diff. @default (diff) => `${Math.abs(diff)}%` (up to two decimals)
- `invert`: boolean = false — Treat a negative diff as the good direction. @default false
- `accessibilityLabel`: string — Replaces the announced text ("up 12% vs last month").
- `w`: DimensionProp — Width
- `h`: DimensionProp — Height
- `miw`: DimensionProp — Minimum width
- `maw`: DimensionProp — Maximum width
- `mih`: DimensionProp — Minimum height
- `mah`: DimensionProp — Maximum height
- `bg`: ThemeColor — Background: a `theme.backgrounds` token (`'surface'`, `'subtle'`, `'elevated'`…), a palette name (its subtle tint), `'primary.5'` shade syntax, or any CSS color.
- `opacity`: number — Opacity, `0`–`1`

Also accepts the shared props — base (`style` `testID`), spacing (`m` `mt` `mr` `mb` `ml` `mx` `my` `p` `pt` `pr` `pb` `pl` `px` `py`), visibility (`lightHidden` `darkHidden` `hiddenFrom` `visibleFrom`): https://plocks.dev/llms/guides/shared-props.md

### StatDescription

- `children`: React.ReactNode
- `w`: DimensionProp — Width
- `h`: DimensionProp — Height
- `miw`: DimensionProp — Minimum width
- `maw`: DimensionProp — Maximum width
- `mih`: DimensionProp — Minimum height
- `mah`: DimensionProp — Maximum height
- `bg`: ThemeColor — Background: a `theme.backgrounds` token (`'surface'`, `'subtle'`, `'elevated'`…), a palette name (its subtle tint), `'primary.5'` shade syntax, or any CSS color.
- `opacity`: number — Opacity, `0`–`1`

Also accepts the shared props — base (`style` `testID`), spacing (`m` `mt` `mr` `mb` `ml` `mx` `my` `p` `pt` `pr` `pb` `pl` `px` `py`), visibility (`lightHidden` `darkHidden` `hiddenFrom` `visibleFrom`): https://plocks.dev/llms/guides/shared-props.md

### StatCountdown

- `label`: React.ReactNode — What is being counted down to ("Launch in").
- `targetDate`: Date | number — Count down to this moment (a `Date` or a timestamp in ms). Takes precedence over `duration`.
- `duration`: number — Count down through this many milliseconds, starting on mount (see `autoStart`).
- `format`: string = 'dd:hh:mm:ss' — How the remaining time is written. Tokens: `d`/`dd` days, `h`/`hh` hours, `m`/`mm` minutes, `s`/`ss` seconds (doubled = two digits); other characters are kept. The largest unit present absorbs the ones left out, so `"mm:ss"` shows 90 minutes as `90:00`.
- `interval`: number = 1000 — How often the displayed time updates, in ms. @default 1000
- `autoStart`: boolean = true — Start counting on mount. @default true
- `onComplete`: () => void — Called once when the countdown reaches zero.
- `completedLabel`: React.ReactNode — Shown in place of the time once the countdown has reached zero. Defaults to the zeroed time.
- `getAccessibilityLabel`: (remaining: DurationParts) => string = "2 days, 3 hours, 5 minutes" / "less than a minute" — Builds the remaining-time phrase a screen reader announces after the label. It is called with the time left rounded down to the minute, and only when that minute changes, so the countdown is not re-announced on every tick. The default phrase is translated through `useI18n` (`plocks.countdown_*`).
- `accessibilityLabel`: string — Replaces the whole announced text (label and remaining time, or "time is up" at the end).
- `valueStyle`: TextStyle — Style of the time text.
- `w`: DimensionProp — Width
- `h`: DimensionProp — Height
- `miw`: DimensionProp — Minimum width
- `maw`: DimensionProp — Maximum width
- `mih`: DimensionProp — Minimum height
- `mah`: DimensionProp — Maximum height
- `bg`: ThemeColor — Background: a `theme.backgrounds` token (`'surface'`, `'subtle'`, `'elevated'`…), a palette name (its subtle tint), `'primary.5'` shade syntax, or any CSS color.
- `opacity`: number — Opacity, `0`–`1`

Also accepts the shared props — base (`style` `testID`), spacing (`m` `mt` `mr` `mb` `ml` `mx` `my` `p` `pt` `pr` `pb` `pl` `px` `py`), visibility (`lightHidden` `darkHidden` `hiddenFrom` `visibleFrom`): https://plocks.dev/llms/guides/shared-props.md

### Stat.Countdown

- `label`: React.ReactNode — What is being counted down to ("Launch in").
- `targetDate`: Date | number — Count down to this moment (a `Date` or a timestamp in ms). Takes precedence over `duration`.
- `duration`: number — Count down through this many milliseconds, starting on mount (see `autoStart`).
- `format`: string = 'dd:hh:mm:ss' — How the remaining time is written. Tokens: `d`/`dd` days, `h`/`hh` hours, `m`/`mm` minutes, `s`/`ss` seconds (doubled = two digits); other characters are kept. The largest unit present absorbs the ones left out, so `"mm:ss"` shows 90 minutes as `90:00`.
- `interval`: number = 1000 — How often the displayed time updates, in ms. @default 1000
- `autoStart`: boolean = true — Start counting on mount. @default true
- `onComplete`: () => void — Called once when the countdown reaches zero.
- `completedLabel`: React.ReactNode — Shown in place of the time once the countdown has reached zero. Defaults to the zeroed time.
- `getAccessibilityLabel`: (remaining: DurationParts) => string = "2 days, 3 hours, 5 minutes" / "less than a minute" — Builds the remaining-time phrase a screen reader announces after the label. It is called with the time left rounded down to the minute, and only when that minute changes, so the countdown is not re-announced on every tick. The default phrase is translated through `useI18n` (`plocks.countdown_*`).
- `accessibilityLabel`: string — Replaces the whole announced text (label and remaining time, or "time is up" at the end).
- `valueStyle`: TextStyle — Style of the time text.
- `w`: DimensionProp — Width
- `h`: DimensionProp — Height
- `miw`: DimensionProp — Minimum width
- `maw`: DimensionProp — Maximum width
- `mih`: DimensionProp — Minimum height
- `mah`: DimensionProp — Maximum height
- `bg`: ThemeColor — Background: a `theme.backgrounds` token (`'surface'`, `'subtle'`, `'elevated'`…), a palette name (its subtle tint), `'primary.5'` shade syntax, or any CSS color.
- `opacity`: number — Opacity, `0`–`1`

Also accepts the shared props — base (`style` `testID`), spacing (`m` `mt` `mr` `mb` `ml` `mx` `my` `p` `pt` `pr` `pb` `pl` `px` `py`), visibility (`lightHidden` `darkHidden` `hiddenFrom` `visibleFrom`): https://plocks.dev/llms/guides/shared-props.md

### Stat.Diff

- `value` (required): number — Change in percent; its sign picks the arrow and color.
- `label`: React.ReactNode — Text after the diff ("vs last month").
- `format`: (diff: number) => string = (diff) => `${Math.abs(diff)}%` (up to two decimals) — Formats the diff. @default (diff) => `${Math.abs(diff)}%` (up to two decimals)
- `invert`: boolean = false — Treat a negative diff as the good direction. @default false
- `accessibilityLabel`: string — Replaces the announced text ("up 12% vs last month").
- `w`: DimensionProp — Width
- `h`: DimensionProp — Height
- `miw`: DimensionProp — Minimum width
- `maw`: DimensionProp — Maximum width
- `mih`: DimensionProp — Minimum height
- `mah`: DimensionProp — Maximum height
- `bg`: ThemeColor — Background: a `theme.backgrounds` token (`'surface'`, `'subtle'`, `'elevated'`…), a palette name (its subtle tint), `'primary.5'` shade syntax, or any CSS color.
- `opacity`: number — Opacity, `0`–`1`

Also accepts the shared props — base (`style` `testID`), spacing (`m` `mt` `mr` `mb` `ml` `mx` `my` `p` `pt` `pr` `pb` `pl` `px` `py`), visibility (`lightHidden` `darkHidden` `hiddenFrom` `visibleFrom`): https://plocks.dev/llms/guides/shared-props.md

### Stat.Label

- `children`: React.ReactNode
- `w`: DimensionProp — Width
- `h`: DimensionProp — Height
- `miw`: DimensionProp — Minimum width
- `maw`: DimensionProp — Maximum width
- `mih`: DimensionProp — Minimum height
- `mah`: DimensionProp — Maximum height
- `bg`: ThemeColor — Background: a `theme.backgrounds` token (`'surface'`, `'subtle'`, `'elevated'`…), a palette name (its subtle tint), `'primary.5'` shade syntax, or any CSS color.
- `opacity`: number — Opacity, `0`–`1`

Also accepts the shared props — base (`style` `testID`), spacing (`m` `mt` `mr` `mb` `ml` `mx` `my` `p` `pt` `pr` `pb` `pl` `px` `py`), visibility (`lightHidden` `darkHidden` `hiddenFrom` `visibleFrom`): https://plocks.dev/llms/guides/shared-props.md

### Stat.Value

- `value`: number | string — The metric. Numbers are formatted; strings render as given. `children` is used when omitted.
- `children`: React.ReactNode — Custom value content, used when `value` is omitted.
- `w`: DimensionProp — Width
- `h`: DimensionProp — Height
- `miw`: DimensionProp — Minimum width
- `maw`: DimensionProp — Maximum width
- `mih`: DimensionProp — Minimum height
- `mah`: DimensionProp — Maximum height
- `bg`: ThemeColor — Background: a `theme.backgrounds` token (`'surface'`, `'subtle'`, `'elevated'`…), a palette name (its subtle tint), `'primary.5'` shade syntax, or any CSS color.
- `opacity`: number — Opacity, `0`–`1`
- `prefix`: string — Static text rendered before the value (e.g. `"$"`).
- `suffix`: string — Static text rendered after the value (e.g. `" ms"`).
- `animate`: boolean = false — Roll the digits to their new positions when a numeric value changes (rendered through `RollingNumber`, which honours reduced motion). Ignored for string values.
- `decimalScale`: number — Number of decimal places to render. Omit to keep the value's own precision.
- `fixedDecimalScale`: boolean — Pad the decimal part with zeros up to `decimalScale`.
- `thousandSeparator`: boolean | string — `true` for `,`, or an explicit separator string.

Also accepts the shared props — base (`style` `testID`), spacing (`m` `mt` `mr` `mb` `ml` `mx` `my` `p` `pt` `pr` `pb` `pl` `px` `py`), visibility (`lightHidden` `darkHidden` `hiddenFrom` `visibleFrom`): https://plocks.dev/llms/guides/shared-props.md

## Examples

### Basics

A label, a formatted value and a description. Numbers are formatted with `prefix`, `suffix`, `decimalScale` and `thousandSeparator`.

```tsx
import { Stat } from '@plocks/ui';

export function Demo() {
  return (
    <Stat
      label="Revenue"
      value={48250}
      prefix="$"
      thousandSeparator
      description="Last 30 days"
      w={220}
    />
  );
}
```

### Trend

`diff` shows the change as an arrow and percentage. `invertDiff` marks a decrease as the good direction.

```tsx
import { Flex, Stat } from '@plocks/ui';

export function Demo() {
  return (
    <Flex gap="xl" wrap="wrap">
      <Stat label="Signups" value={1284} thousandSeparator diff={12.5} diffLabel="vs last week" />
      <Stat label="Sessions" value={9420} thousandSeparator diff={-3} diffLabel="vs last week" />
      <Stat label="Error rate" value={0.42} suffix="%" diff={-18} invertDiff diffLabel="vs last week" />
    </Flex>
  );
}
```

### Animated Value

`animate` rolls the digits of a numeric value to their new positions when it changes.

```tsx
import { useState } from 'react';
import { Button, Flex, Stat } from '@plocks/ui';

export function Demo() {
  const [value, setValue] = useState(1284);

  return (
    <Flex direction="column" align="flex-start" gap="md">
      <Stat label="Active users" value={value} thousandSeparator animate size="lg" />
      <Button variant="outline" onPress={() => setValue((current) => current + 137)}>Refresh</Button>
    </Flex>
  );
}
```

### Loading

`loading` swaps each part for a skeleton of the same size, so the layout holds when the data arrives.

```tsx
import { Stat } from '@plocks/ui';

export function Demo() {
  return (
    <Stat
      loading
      label="Revenue"
      value={48250}
      diff={8}
      description="Last 30 days"
      w={220}
    />
  );
}
```

### Compound Parts

Compose `Stat.Label`, `Stat.Value`, `Stat.Diff` and `Stat.Description` as children for a custom order or layout.

```tsx
import { Icon, Stat } from '@plocks/ui';

export function Demo() {
  return (
    <Stat align="center" size="lg">
      <Icon name="star" size={24} color="warning" />
      <Stat.Value value={4.8} decimalScale={1} fixedDecimalScale />
      <Stat.Label>Average rating</Stat.Label>
      <Stat.Diff value={0.3} format={(diff) => Math.abs(diff).toFixed(1)} label="this month" />
    </Stat>
  );
}
```

### Countdown

`Stat.Countdown` shows a label and a live countdown to `targetDate` (or through a `duration`), written with `format` and replaced by `completedLabel` at zero.

```tsx
import { useMemo } from 'react';
import { Stat } from '@plocks/ui';

export function Demo() {
  const launch = useMemo(() => Date.now() + 3 * 86_400_000 + 5 * 3_600_000, []);

  return (
    <Stat w={220}>
      <Stat.Countdown label="Launch in" targetDate={launch} completedLabel="Live" />
    </Stat>
  );
}
```
