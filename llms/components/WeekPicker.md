# WeekPicker

Select weeks individually, in multiples, or as a range. Each selected value is a Date at the start of the week. Set firstDayOfWeek on the picker to choose the week boundary.

## Metadata

- Import: `import { WeekPicker } from '@plocks/dates';`
- Install: `npm install @plocks/dates` — a separate package from `@plocks/ui`
- Since: 0.4.0
- Docs: https://plocks.dev/components/WeekPicker
- Source: https://github.com/platform-blocks/plocks/tree/main/packages/dates/src/components/WeekPicker

## Props

- `w`: DimensionProp — Width
- `h`: DimensionProp — Height
- `miw`: DimensionProp — Minimum width
- `maw`: DimensionProp — Maximum width
- `mih`: DimensionProp — Minimum height
- `mah`: DimensionProp — Maximum height
- `bg`: ThemeColor — Background: a `theme.backgrounds` token (`'surface'`, `'subtle'`, `'elevated'`…), a palette name (its subtle tint), `'primary.5'` shade syntax, or any CSS color.
- `opacity`: number — Opacity, `0`–`1`
- `defaultValue`: CalendarValue

Plus the `Calendar` props (`level` `defaultLevel` `onLevelChange` `withNativeLevelSelect` `yearsSelectRange` `date` `defaultDate` `onDateChange` `value` `onChange` `type` `minDate` `maxDate` `excludeDate` `locale` `firstDayOfWeek` `weekendDays` `withCellSpacing` `hideOutsideDates` `hideWeekdays` `highlightToday` `numberOfMonths` `consistentWeeks` `getDayProps` `renderDay` `size` `fullWidth` `static`): https://plocks.dev/llms/components/Calendar.md

Also accepts the shared props — base (`style` `testID`), spacing (`m` `mt` `mr` `mb` `ml` `mx` `my` `p` `pt` `pr` `pb` `pl` `px` `py`), visibility (`lightHidden` `darkHidden` `hiddenFrom` `visibleFrom`), disclaimer (`disclaimer` `disclaimerProps`): https://plocks.dev/llms/guides/shared-props.md

## Examples

### Basics

Select weeks individually, in multiples, or as a range. Each selected value is a Date at the start of the week. Set firstDayOfWeek on the picker to choose the week boundary.

```tsx
import { WeekPicker } from '@plocks/dates';

export function Demo() {
  return <WeekPicker type="range" />;
}
```
