# DateTimePicker

DateTimePicker is a form field that picks a date and a time of day in one panel, composing the Calendar and the TimePicker wheels.

## Metadata

- Import: `import { DateTimePicker } from '@plocks/dates';`
- Install: `npm install @plocks/dates` — a separate package from `@plocks/ui`
- Since: 0.5.0
- Tags: date, time, datetime, picker, calendar, form
- Docs: https://plocks.dev/components/DateTimePicker
- Source: https://github.com/platform-blocks/plocks/tree/main/packages/dates/src/components/DateTimePicker

## Props

- `value`: Date | null — Controlled value.
- `defaultValue`: Date | null — Initial value when uncontrolled.
- `onChange`: (value: Date | null) => void — Called when the value changes (`null` when cleared).
- `valueFormat`: string = 'MMM d, yyyy HH:mm' (with `:ss` / `hh:mm A` per `withSeconds` / `timeFormat`) — How the value reads in the field. Tokens: `yyyy` `yy`, `MMMM` `MMM` `MM` `M`, `dd` `d`, `HH` `H` (24-hour), `hh` `h` (12-hour), `mm`, `ss`, `A` / `a` (AM/PM); text in `[brackets]` is literal.
- `applyOnSubmit`: boolean = true — Hold the selection as a draft while the panel is a sheet or modal: the value changes when the submit button is pressed, and dismissing the panel discards the draft. `false` (and any popover) changes the value on every pick.
- `submitButtonLabel`: string = 'Apply' (`'Done'` when nothing is drafted) — Label of the button that confirms the panel. @default 'Apply' (`'Done'` when nothing is drafted)
- `closeDropdownOnPresetSelect`: boolean = false — Close the panel when a preset is picked, committing it. @default false
- `modalTitle`: string = 'Select date and time' — Title of the panel sheet / name of the popover. @default 'Select date and time'
- `onOpen`: () => void — Called when the panel opens.
- `onClose`: () => void — Called when the panel closes.
- `w`: DimensionProp — Width
- `h`: DimensionProp — Height
- `miw`: DimensionProp — Minimum width
- `maw`: DimensionProp — Maximum width
- `mih`: DimensionProp — Minimum height
- `mah`: DimensionProp — Maximum height
- `bg`: ThemeColor — Background: a `theme.backgrounds` token (`'surface'`, `'subtle'`, `'elevated'`…), a palette name (its subtle tint), `'primary.5'` shade syntax, or any CSS color.
- `opacity`: number — Opacity, `0`–`1`
- `withSeconds`: boolean = false — Show a seconds wheel (and seconds in the default `valueFormat`). @default false
- `timeFormat`: 12 | 24 = 24 — 12-hour wheels with an AM/PM column, or 24-hour. @default 24
- `minuteStep`: number = 1 — Step of the minute wheel. @default 1
- `secondStep`: number = 1 — Step of the second wheel. @default 1
- `minDate`: Date — Earliest selectable moment: earlier days are disabled and an earlier time is raised to it.
- `maxDate`: Date — Latest selectable moment: later days are disabled and a later time is lowered to it.
- `presets`: readonly DatePreset[] — Quick picks shown as buttons under the calendar. Each has a `label` and a `value`: a `Date`, a date string (`'2026-03-10T09:30'`), or a function returning a `Date` (`() => new Date()` for "Now"). Picking one sets date and time together and brings its month into view.
- `locale`: string = 'en-US' — Locale of month / weekday names and day labels. @default 'en-US'
- `calendarProps`: DateTimeCalendarProps — Extra props for the calendar (first day of week, excluded dates, level selects, …).
- `timePickerProps`: DateTimeTimePickerProps — Width / height of the time wheels.
- `dropdownType`: PickerDropdownType = 'modal' — How the panel is presented: - `'modal'` — a centered dialog card; - `'sheet'` — a bottom sheet (full width, slides up); - `'popover'` — a dropdown anchored to the field on desktop web (the centered card on native and on phone / tablet browsers). Accepts a responsive object keyed by breakpoint, e.g. `{ base: 'sheet', md: 'popover' }`.
- `cancelLabel`: string = 'Cancel' — Label of the button that discards the draft (`applyOnSubmit`). @default 'Cancel'
- `styles`: StylesProp<Slot, Props> — Style overrides for the component's named parts. Applied after the component's own styles, and after `theme.components[name].styles`.

Also accepts the shared props — field (`label` `description` `error` `success` `helperText` `required` `withAsterisk` `disabled` `readOnly` `size` `radius` `variant` `name` `accessibilityLabel` `accessibilityHint` `keyboardFocusId` `labelProps` `descriptionProps` `onFocus` `onBlur`), text field (`placeholder` `placeholderTextColor` `clearable` `clearButtonLabel` `onClear` `startSection` `endSection` `startSectionProps` `endSectionProps`), base (`style` `testID`), spacing (`m` `mt` `mr` `mb` `ml` `mx` `my` `p` `pt` `pr` `pb` `pl` `px` `py`), sizing (`fullWidth`), visibility (`lightHidden` `darkHidden` `hiddenFrom` `visibleFrom`), disclaimer (`disclaimer` `disclaimerProps`): https://plocks.dev/llms/guides/shared-props.md

## Sub-components

`import { InlineDateTimePicker } from '@plocks/dates';`

### InlineDateTimePicker

- `value`: Date | null — Controlled value; `null` is "nothing picked".
- `defaultValue`: Date | null — Initial value when uncontrolled.
- `onChange`: (value: Date) => void — Called with the new date-time on every day, wheel or preset pick.
- `onPresetSelect`: (value: Date, preset: DatePreset) => void — Called after `onChange` when the pick came from a preset.
- `disabled`: boolean = false — Dim the panel and ignore input. @default false
- `accessibilityLabel`: string = 'Date and time' — Accessible name of the panel (a `group`). @default 'Date and time'
- `w`: DimensionProp — Width
- `h`: DimensionProp — Height
- `miw`: DimensionProp — Minimum width
- `maw`: DimensionProp — Maximum width
- `mih`: DimensionProp — Minimum height
- `mah`: DimensionProp — Maximum height
- `bg`: ThemeColor — Background: a `theme.backgrounds` token (`'surface'`, `'subtle'`, `'elevated'`…), a palette name (its subtle tint), `'primary.5'` shade syntax, or any CSS color.
- `opacity`: number — Opacity, `0`–`1`
- `withSeconds`: boolean = false — Show a seconds wheel (and seconds in the default `valueFormat`). @default false
- `timeFormat`: 12 | 24 = 24 — 12-hour wheels with an AM/PM column, or 24-hour. @default 24
- `minuteStep`: number = 1 — Step of the minute wheel. @default 1
- `secondStep`: number = 1 — Step of the second wheel. @default 1
- `minDate`: Date — Earliest selectable moment: earlier days are disabled and an earlier time is raised to it.
- `maxDate`: Date — Latest selectable moment: later days are disabled and a later time is lowered to it.
- `presets`: readonly DatePreset[] — Quick picks shown as buttons under the calendar. Each has a `label` and a `value`: a `Date`, a date string (`'2026-03-10T09:30'`), or a function returning a `Date` (`() => new Date()` for "Now"). Picking one sets date and time together and brings its month into view.
- `locale`: string = 'en-US' — Locale of month / weekday names and day labels. @default 'en-US'
- `size`: SizeValue = 'md' — Size of the calendar. @default 'md'
- `calendarProps`: DateTimeCalendarProps — Extra props for the calendar (first day of week, excluded dates, level selects, …).
- `timePickerProps`: DateTimeTimePickerProps — Width / height of the time wheels.

Also accepts the shared props — base (`style` `testID`), spacing (`m` `mt` `mr` `mb` `ml` `mx` `my` `p` `pt` `pr` `pb` `pl` `px` `py`), visibility (`lightHidden` `darkHidden` `hiddenFrom` `visibleFrom`): https://plocks.dev/llms/guides/shared-props.md

`DateTimePicker.Inline` has no props interface of its own.

## Examples

### Basics

DateTimePicker opens a calendar and time wheels from one field. In a sheet or modal the pick is a draft until Apply is pressed.

```tsx
import { useState } from 'react';
import { DateTimePicker } from '@plocks/dates';

export function Demo() {
  const [value, setValue] = useState<Date | null>(null);

  return (
    <DateTimePicker
      label="Starts at"
      placeholder="Pick date and time"
      value={value}
      onChange={setValue}
      clearable
      fullWidth
    />
  );
}
```

### Presets

`presets` adds quick picks under the calendar; a function value such as `() => new Date()` is resolved when it is pressed. `closeDropdownOnPresetSelect` commits the preset and closes the panel.

```tsx
import { DateTimePicker } from '@plocks/dates';

const tomorrowAt = (hours: number) => () => {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  date.setHours(hours, 0, 0, 0);
  return date;
};

export function Demo() {
  return (
    <DateTimePicker
      label="Remind me"
      presets={[
        { label: 'Now', value: () => new Date() },
        { label: 'Tomorrow 9:00', value: tomorrowAt(9) },
        { label: 'Tomorrow 17:00', value: tomorrowAt(17) },
      ]}
      closeDropdownOnPresetSelect
      fullWidth
    />
  );
}
```

### Format and limits

`valueFormat` sets how the value reads in the field, `timeFormat` and `withSeconds` shape the wheels, and `minDate` / `maxDate` limit the pick to the minute.

```tsx
import { DateTimePicker } from '@plocks/dates';

export function Demo() {
  return (
    <DateTimePicker
      label="Delivery window"
      defaultValue={new Date(2026, 2, 10, 14, 30)}
      valueFormat="dd/MM/yyyy hh:mm:ss A"
      timeFormat={12}
      withSeconds
      minDate={new Date(2026, 2, 5, 9, 0)}
      maxDate={new Date(2026, 2, 25, 18, 0)}
      fullWidth
    />
  );
}
```

### Responsive dropdown

`dropdownType` takes a value per breakpoint: here a bottom sheet with Cancel / Apply on phones and a popover that changes the value on every pick from `md` up.

```tsx
import { DateTimePicker } from '@plocks/dates';

export function Demo() {
  return (
    <DateTimePicker
      label="Departure"
      dropdownType={{ base: 'sheet', md: 'popover' }}
      submitButtonLabel="Set departure"
      fullWidth
    />
  );
}
```

### Inline

`InlineDateTimePicker` is the same panel without a field: the calendar and the wheels edit one `Date`.

```tsx
import { useState } from 'react';
import { DateTimePicker } from '@plocks/dates';

export function Demo() {
  const [value, setValue] = useState<Date | null>(new Date(2026, 2, 10, 14, 30));

  return <DateTimePicker.Inline value={value} onChange={setValue} minuteStep={5} />;
}
```

### Styles API

`styles` targets the date-time picker's named parts: `root`, `label`, `description`, `error`, `helperText`, `frame`, `input`, `startSection`, `endSection`, `pills`, `pill` and `dropdown`. Set the same object on `theme.components.DateTimePicker.styles` to restyle every date-time picker.

```tsx
import { DateTimePicker } from '@plocks/dates';

export function Demo() {
  return (
    <DateTimePicker
      label="Liftoff"
      styles={{
        label: { textTransform: 'uppercase', letterSpacing: 1 },
        frame: { borderWidth: 2, borderRadius: 0 },
        input: { fontWeight: '600' },
      }}
    />
  );
}
```
