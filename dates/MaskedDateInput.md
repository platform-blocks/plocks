# MaskedDateInput

Enter a date in locale-ordered day, month and year fields, paste a complete date, or choose one from the calendar. Incomplete or invalid input yields a null value. Enable withTime for hours and minutes.

## Metadata

- Import: `import { MaskedDateInput } from '@plocks/dates';`
- Install: `npm install @plocks/dates` — a separate package from `@plocks/ui`
- Since: 0.4.0
- Docs: https://plocks.dev/components/MaskedDateInput
- Source: https://github.com/platform-blocks/plocks/tree/main/packages/dates/src/components/MaskedDateInput

## Props

- `value`: Date | null
- `defaultValue`: Date | null
- `onChange`: (date: Date | null) => void
- `locale`: string
- `fieldOrder`: readonly [DateSegment, DateSegment, DateSegment]
- `separator`: string = '/'
- `withTime`: boolean = false
- `withCalendar`: boolean = true
- `minDate`: Date
- `maxDate`: Date
- `invalidMessage`: string
- `presets`: readonly DatePreset[] — Quick-pick dates shown as buttons under the calendar: each has a `label` and a `value` (a `Date`, a date string, or a function returning a `Date`). Picking one fills the segments (with `withTime`, its time of day too) and brings its month into view; the preset matching the value shows as pressed.
- `closeDropdownOnPresetSelect`: boolean = false — Close the calendar when a preset is picked. @default false
- `dropdownType`: PickerDropdownProps['dropdownType'] = 'popover' — How the calendar is presented: `'popover'` (default) anchors it to the calendar button on desktop web and shows the centered card on native and phone / tablet browsers; `'modal'` is always the centered card; `'sheet'` a bottom sheet. Accepts a per-breakpoint object such as `{ base: 'sheet', md: 'popover' }`.
- `applyOnSubmit`: boolean = false — Treat the selection as a draft while the panel is a sheet or modal: the value only changes when the user presses the apply button, and dismissing the panel (cancel, close button, backdrop, Escape / back) discards the draft. Has no effect on a popover.
- `applyLabel`: string = 'Apply' — Label of the button that applies the draft (`applyOnSubmit`). @default 'Apply'
- `cancelLabel`: string = 'Cancel' — Label of the button that discards the draft (`applyOnSubmit`). @default 'Cancel'
- `styles`: StylesProp<Slot, Props> — Style overrides for the component's named parts. Applied after the component's own styles, and after `theme.components[name].styles`.

Also accepts the shared props — field (`label` `description` `error` `helperText` `required` `disabled` `readOnly` `size` `accessibilityLabel`), base (`style` `testID`): https://plocks.dev/llms/guides/shared-props.md

## Types

```ts
export type DateSegment = 'day' | 'month' | 'year';
```

## Examples

### Basics

Enter a date in locale-ordered day, month and year fields, paste a complete date, or choose one from the calendar. Incomplete or invalid input yields a null value. Enable withTime for hours and minutes.

```tsx
import { MaskedDateInput } from '@plocks/dates';

export function Demo() {
  return <MaskedDateInput label="Date of birth" locale="en-GB" />;
}
```

### Presets

`presets` adds quick-pick dates to the calendar dropdown; `closeDropdownOnPresetSelect` closes it once one is picked.

```tsx
import { MaskedDateInput } from '@plocks/dates';

const inDays = (days: number) => () => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date;
};

export function Demo() {
  return (
    <MaskedDateInput
      label="Due date"
      presets={[
        { label: 'Today', value: inDays(0) },
        { label: 'Tomorrow', value: inDays(1) },
        { label: 'Next week', value: inDays(7) },
      ]}
      closeDropdownOnPresetSelect
    />
  );
}
```

### Styles API

`styles` targets the masked date input's named parts: `root`, `label`, `description`, `error`, `helperText`, `frame`, `input` and `separator`. Set the same object on `theme.components.MaskedDateInput.styles` to restyle every masked date input.

```tsx
import { MaskedDateInput } from '@plocks/dates';

export function Demo() {
  return (
    <MaskedDateInput
      label="Launch date"
      styles={{
        label: { textTransform: 'uppercase', letterSpacing: 1 },
        frame: { borderWidth: 2, borderRadius: 0 },
        input: { fontWeight: '600' },
        separator: { opacity: 0.4 },
      }}
    />
  );
}
```
