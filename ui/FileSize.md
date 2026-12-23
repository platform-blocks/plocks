# FileSize

FileSize renders a byte count as a human-readable size such as `1.45 kB`.

## Metadata

- Import: `import { FileSize } from '@plocks/ui';`
- Since: 0.5.0
- Tags: file, size, bytes, format, text
- Docs: https://plocks.dev/components/FileSize
- Source: https://github.com/platform-blocks/plocks/tree/main/packages/ui/src/components/FileSize

## Props

- `value` (required): number — Size in bytes. `NaN` and `±Infinity` render as `0 B`.
- `w`: DimensionProp — Width
- `h`: DimensionProp — Height
- `miw`: DimensionProp — Minimum width
- `maw`: DimensionProp — Maximum width
- `mih`: DimensionProp — Minimum height
- `mah`: DimensionProp — Maximum height
- `bg`: ThemeColor — Background: a `theme.backgrounds` token (`'surface'`, `'subtle'`, `'elevated'`…), a palette name (its subtle tint), `'primary.5'` shade syntax, or any CSS color.
- `opacity`: number — Opacity, `0`–`1`
- `decimals`: number = 2 — Maximum number of fraction digits. Trailing zeros are dropped (`1 kB`, not `1.00 kB`).
- `binary`: boolean = false — Use binary (IEC) units — 1024 bytes per step, `KiB`, `MiB`, … — instead of decimal (SI) units with 1000 bytes per step (`kB`, `MB`, …).
- `locale`: string | string[] — BCP 47 locale(s) for the number part (decimal separator, grouping). Falls back to the runtime default, then to a plain `1234.56` rendering, when the runtime's `Intl` does not know the locale. Unit names are not translated.
- `unitDisplay`: 'short' | 'long' = 'short' — `'short'` renders unit symbols (`kB`), `'long'` English unit names (`kilobytes`).

Plus the `Text` props (`variant` `textRole` `size` `c` `fw` `ta` `lh` `lts` `tt` `fs` `td` `ff` `stroke` `flex` `shrink` `position` `top` `right` `bottom` `left` `as` `selectable` `onPress` `onLayout` `numberOfLines` `ellipsizeMode` `id` `nativeID`): https://plocks.dev/llms/components/Text.md

Also accepts the shared props — base (`style` `testID`), spacing (`m` `mt` `mr` `mb` `ml` `mx` `my` `p` `pt` `pr` `pb` `pl` `px` `py`), visibility (`lightHidden` `darkHidden` `hiddenFrom` `visibleFrom`): https://plocks.dev/llms/guides/shared-props.md

## Examples

### Basics

Pass a byte count as `value`. FileSize accepts every `Text` prop.

```tsx
import { FileSize, Flex } from '@plocks/ui';

export function Demo() {
  return (
    <Flex direction="column" gap="xs">
      <FileSize value={0} />
      <FileSize value={1450} />
      <FileSize value={5_368_709} />
      <FileSize value={2_500_000_000} fw="semibold" />
    </Flex>
  );
}
```

### Binary Units

`binary` divides by 1024 and uses IEC symbols (`KiB`, `MiB`) instead of decimal ones.

```tsx
import { FileSize, Flex } from '@plocks/ui';

export function Demo() {
  return (
    <Flex direction="column" gap="xs">
      <FileSize value={1_048_576} />
      <FileSize value={1_048_576} binary />
    </Flex>
  );
}
```

### Precision and Units

`decimals` caps the fraction digits, `unitDisplay="long"` spells the unit out, and `locale` formats the number part.

```tsx
import { FileSize, Flex } from '@plocks/ui';

export function Demo() {
  return (
    <Flex direction="column" gap="xs">
      <FileSize value={1_234_567} decimals={0} />
      <FileSize value={1_234_567} decimals={3} />
      <FileSize value={1_234_567} unitDisplay="long" />
      <FileSize value={1_234_567} locale="de-DE" />
    </Flex>
  );
}
```
