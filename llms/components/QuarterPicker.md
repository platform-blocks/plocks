# QuarterPicker

Select quarters individually, in multiples, or as a range. Each selected value is a Date at the start of the quarter.

## Metadata

- Import: `import { QuarterPicker } from '@plocks/dates';`
- Install: `npm install @plocks/dates` — a separate package from `@plocks/ui`
- Since: 0.4.0
- Docs: https://plocks.dev/components/QuarterPicker
- Source: https://github.com/platform-blocks/plocks/tree/main/packages/dates/src/components/QuarterPicker

## Props

- `formatQuarter`: (quarter: number, year: number) => string
- `type`: 'single' | 'multiple' | 'range'
- `value`: CalendarValue
- `defaultValue`: CalendarValue
- `onChange`: (value: CalendarValue) => void

Plus the `MonthPicker` props (`year` `onYearChange` `minDate` `maxDate` `size` `hideHeader` `fullWidth`): https://plocks.dev/llms/components/MonthPicker.md

Also accepts the shared props — base (`style` `testID`): https://plocks.dev/llms/guides/shared-props.md

## Examples

### Basics

Select quarters individually, in multiples, or as a range. Each selected value is a Date at the start of the quarter.

```tsx
import { QuarterPicker } from '@plocks/dates';

export function Demo() {
  return <QuarterPicker type="range" />;
}
```
