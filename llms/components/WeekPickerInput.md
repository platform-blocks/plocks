# WeekPickerInput

Select weeks individually, in multiples, or as a range. Each selected value is a Date at the start of the week. Set firstDayOfWeek on the picker to choose the week boundary.

## Metadata

- Import: `import { WeekPickerInput } from '@plocks/dates';`
- Install: `npm install @plocks/dates` — a separate package from `@plocks/ui`
- Since: 0.4.0
- Docs: https://plocks.dev/components/WeekPickerInput
- Source: https://github.com/platform-blocks/plocks/tree/main/packages/dates/src/components/WeekPickerInput

## Props

- `weekPickerProps`: Omit<WeekPickerProps, 'value' | 'onChange' | 'defaultValue' | 'type'>
- `locale`: string
- `formatValue`: (date: Date) => string
- `valueDisplay`: 'text' | 'pills' = 'text' — How selected periods show in the field when `type="multiple"`: `'text'` joins them with commas; `'pills'` draws each as a removable pill.
- `maxDisplayedValues`: number = Infinity — With `valueDisplay="pills"`: pills shown before the rest collapse into "+N". @default Infinity
- `modalTitle`: string
- `closeOnSelect`: boolean
- `onOpen`: () => void
- `onClose`: () => void
- `w`: DimensionProp — Width
- `h`: DimensionProp — Height
- `miw`: DimensionProp — Minimum width
- `maw`: DimensionProp — Maximum width
- `mih`: DimensionProp — Minimum height
- `mah`: DimensionProp — Maximum height
- `bg`: ThemeColor — Background: a `theme.backgrounds` token (`'surface'`, `'subtle'`, `'elevated'`…), a palette name (its subtle tint), `'primary.5'` shade syntax, or any CSS color.
- `opacity`: number — Opacity, `0`–`1`
- `type`: 'single' | 'multiple' | 'range'
- `value`: CalendarValue
- `defaultValue`: CalendarValue
- `onChange`: (value: CalendarValue) => void
- `dropdownType`: PickerDropdownType — How the panel is presented: - `'modal'` — a centered dialog card; - `'sheet'` — a bottom sheet (full width, slides up); - `'popover'` — a dropdown anchored to the field on desktop web (the centered card on native and on phone / tablet browsers). Accepts a responsive object keyed by breakpoint, e.g. `{ base: 'sheet', md: 'popover' }`.
- `applyOnSubmit`: boolean = false — Treat the selection as a draft while the panel is a sheet or modal: the value only changes when the user presses the apply button, and dismissing the panel (cancel, close button, backdrop, Escape / back) discards the draft. Has no effect on a popover.
- `applyLabel`: string = 'Apply' — Label of the button that applies the draft (`applyOnSubmit`). @default 'Apply'
- `cancelLabel`: string = 'Cancel' — Label of the button that discards the draft (`applyOnSubmit`). @default 'Cancel'
- `styles`: StylesProp<Slot, Props> — Style overrides for the component's named parts. Applied after the component's own styles, and after `theme.components[name].styles`.

Also accepts the shared props — field (`label` `description` `error` `success` `helperText` `required` `withAsterisk` `disabled` `readOnly` `size` `radius` `variant` `name` `accessibilityLabel` `accessibilityHint` `keyboardFocusId` `labelProps` `descriptionProps` `onFocus` `onBlur`), text field (`placeholder` `placeholderTextColor` `clearable` `clearButtonLabel` `onClear` `startSection` `endSection` `startSectionProps` `endSectionProps`), base (`style` `testID`), spacing (`m` `mt` `mr` `mb` `ml` `mx` `my` `p` `pt` `pr` `pb` `pl` `px` `py`), sizing (`fullWidth`), visibility (`lightHidden` `darkHidden` `hiddenFrom` `visibleFrom`), disclaimer (`disclaimer` `disclaimerProps`): https://plocks.dev/llms/guides/shared-props.md

## Examples

### Basics

Select weeks individually, in multiples, or as a range. Each selected value is a Date at the start of the week. Set firstDayOfWeek on the picker to choose the week boundary.

```tsx
import { WeekPickerInput } from '@plocks/dates';

export function Demo() {
  return <WeekPickerInput type="range" label="Reporting period" clearable />;
}
```

### Styles API

`styles` targets the week picker input's named parts: `root`, `label`, `description`, `error`, `helperText`, `frame`, `input`, `startSection`, `endSection`, `pills`, `pill` and `dropdown`. Set the same object on `theme.components.WeekPickerInput.styles` to restyle every week picker input.

```tsx
import { WeekPickerInput } from '@plocks/dates';

export function Demo() {
  return (
    <WeekPickerInput
      label="Reporting week"
      styles={{
        label: { textTransform: 'uppercase', letterSpacing: 1 },
        frame: { borderWidth: 2, borderRadius: 0 },
        input: { fontWeight: '600' },
      }}
    />
  );
}
```
