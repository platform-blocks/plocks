# DatePickerInput

DatePickerInput opens a calendar from a form field to select a date.

## Metadata

- Import: `import { DatePickerInput } from '@plocks/dates';`
- Install: `npm install @plocks/dates` — a separate package from `@plocks/ui`
- Since: 0.1.0
- Docs: https://plocks.dev/components/DatePickerInput
- Source: https://github.com/platform-blocks/plocks/tree/main/packages/dates/src/components/DatePickerInput

## Props

- `value`: CalendarValue — Selected value; type depends on `type` prop
- `defaultValue`: CalendarValue — Initial value for uncontrolled usage
- `onChange`: (value: CalendarValue) => void — Called when value changes
- `type`: 'single' | 'multiple' | 'range' = 'single' — Selection behavior
- `calendarProps`: Partial<CoreCalendarProps> — Pass-through customization for underlying Calendar
- `displayFormat`: string = 'MMMM d — Format string for displaying value in the input (tokens: yyyy, yy, MMMM, MMM, MM, M, dd, d).
- `valueDisplay`: 'text' | 'pills' = 'text' — How selected dates show in the field when `type="multiple"`: `'text'` joins them with commas; `'pills'` draws each as a removable pill.
- `maxDisplayedValues`: number = Infinity — With `valueDisplay="pills"`: pills shown before the rest collapse into "+N". @default Infinity
- `presets`: readonly DatePickerPreset[] — Quick-pick dates shown as buttons under the calendar. Picking one selects it (adds / removes it for `type="multiple"`, sets the whole range for `type="range"` when the preset is a `[start, end]` pair) and brings its month into view; the preset matching the value shows as pressed.
- `closeDropdownOnPresetSelect`: boolean = false — Close the picker when a preset is picked. @default false
- `closeOnSelect`: boolean = true for `single` — Close the picker after a selection completes. @default true for `single`
- `modalTitle`: string — Title of the picker sheet / name of the popover. Defaults by `type` ("Select date", …).
- `onOpen`: () => void — Called when the picker opens.
- `onClose`: () => void — Called when the picker closes.
- `w`: DimensionProp — Width
- `h`: DimensionProp — Height
- `miw`: DimensionProp — Minimum width
- `maw`: DimensionProp — Maximum width
- `mih`: DimensionProp — Minimum height
- `mah`: DimensionProp — Maximum height
- `bg`: ThemeColor — Background: a `theme.backgrounds` token (`'surface'`, `'subtle'`, `'elevated'`…), a palette name (its subtle tint), `'primary.5'` shade syntax, or any CSS color.
- `opacity`: number — Opacity, `0`–`1`
- `dropdownType`: PickerDropdownType = 'modal' — How the panel is presented: - `'modal'` — a centered dialog card; - `'sheet'` — a bottom sheet (full width, slides up); - `'popover'` — a dropdown anchored to the field on desktop web (the centered card on native and on phone / tablet browsers). Accepts a responsive object keyed by breakpoint, e.g. `{ base: 'sheet', md: 'popover' }`.
- `applyOnSubmit`: boolean = false — Treat the selection as a draft while the panel is a sheet or modal: the value only changes when the user presses the apply button, and dismissing the panel (cancel, close button, backdrop, Escape / back) discards the draft. Has no effect on a popover.
- `applyLabel`: string = 'Apply' — Label of the button that applies the draft (`applyOnSubmit`). @default 'Apply'
- `cancelLabel`: string = 'Cancel' — Label of the button that discards the draft (`applyOnSubmit`). @default 'Cancel'
- `styles`: StylesProp<Slot, Props> — Style overrides for the component's named parts. Applied after the component's own styles, and after `theme.components[name].styles`.

Also accepts the shared props — field (`label` `description` `error` `success` `helperText` `required` `withAsterisk` `disabled` `readOnly` `size` `radius` `variant` `name` `accessibilityLabel` `accessibilityHint` `keyboardFocusId` `labelProps` `descriptionProps` `onFocus` `onBlur`), text field (`placeholder` `placeholderTextColor` `clearable` `clearButtonLabel` `onClear` `startSection` `endSection` `startSectionProps` `endSectionProps`), base (`style` `testID`), spacing (`m` `mt` `mr` `mb` `ml` `mx` `my` `p` `pt` `pr` `pb` `pl` `px` `py`), sizing (`fullWidth`), visibility (`lightHidden` `darkHidden` `hiddenFrom` `visibleFrom`), disclaimer (`disclaimer` `disclaimerProps`): https://plocks.dev/llms/guides/shared-props.md

## Types

```ts
export interface DatePickerPreset {
  /** Text of the preset button (also its accessible name). */
  label: string;
  /** The date (or, for a range, `[start, end]`) the preset picks. */
  value: DatePreset['value'] | readonly [Date | string, Date | string] | (() => readonly [Date, Date]);
}
```

## Examples

### Basics

DatePickerInput opens a calendar from a form field to select a date.

```tsx
import React, { useState } from 'react';
import { Block, Text } from '@plocks/ui';
import { DatePickerInput } from '@plocks/dates';

export function Demo() {
  const [value, setValue] = useState<Date | null>(null);

  return (
    <Block fullWidth>
      <DatePickerInput
        value={value}
        onChange={(next) => setValue(next as Date | null)}
        placeholder="Select a date"
        label="Date"
        clearable
        fullWidth
      />
      <Text size="sm" c="secondary">
        {value ? `Selected: ${value.toLocaleDateString()}` : 'No date selected'}
      </Text>
    </Block>
  );
}
```

### Variants

Compare the default, filled, outline, and unstyled field shells on DatePickerInput.

```tsx
import { Column } from '@plocks/ui';
import { DatePickerInput } from '@plocks/dates';

const variants = ['default', 'filled', 'outline', 'unstyled'] as const;

export function Demo() {
  return (
    <Column gap="md" fullWidth>
      {variants.map(variant => (
        <DatePickerInput key={variant} variant={variant} label={`${variant} variant`} placeholder="Choose a date" />
      ))}
    </Column>
  );
}
```

### Pills

With `type="multiple"`, `valueDisplay="pills"` shows each date as a removable pill; `maxDisplayedValues` collapses the rest into "+N".

```tsx
import { DatePickerInput } from '@plocks/dates';

export function Demo() {
  return (
    <DatePickerInput
      type="multiple"
      label="Days off"
      valueDisplay="pills"
      maxDisplayedValues={2}
      displayFormat="MMM d"
      defaultValue={[new Date(2026, 2, 3), new Date(2026, 2, 10), new Date(2026, 2, 17)]}
      fullWidth
    />
  );
}
```

### Presets

`presets` adds quick-pick dates under the calendar; for `type="range"` a preset can be a `[start, end]` pair.

```tsx
import { DatePickerInput } from '@plocks/dates';

const inDays = (days: number) => () => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date;
};

export function Demo() {
  return (
    <DatePickerInput
      label="Due date"
      presets={[
        { label: 'Today', value: inDays(0) },
        { label: 'Tomorrow', value: inDays(1) },
        { label: 'In a week', value: inDays(7) },
      ]}
      closeDropdownOnPresetSelect
      fullWidth
    />
  );
}
```

### Responsive dropdown

`dropdownType` takes `'modal'`, `'sheet'`, `'popover'` or one per breakpoint. With `applyOnSubmit`, a sheet or modal holds the selection as a draft until Apply.

```tsx
import { DatePickerInput } from '@plocks/dates';

export function Demo() {
  return (
    <DatePickerInput
      type="range"
      label="Stay"
      dropdownType={{ base: 'sheet', md: 'popover' }}
      applyOnSubmit
      fullWidth
    />
  );
}
```

### Styles API

`styles` targets the date picker input's named parts: `root`, `label`, `description`, `error`, `helperText`, `frame`, `input`, `startSection`, `endSection`, `pills`, `pill` and `dropdown`. Set the same object on `theme.components.DatePickerInput.styles` to restyle every date picker input.

```tsx
import { DatePickerInput } from '@plocks/dates';

export function Demo() {
  return (
    <DatePickerInput
      label="Launch date"
      placeholder="Pick a date"
      styles={{
        label: { textTransform: 'uppercase', letterSpacing: 1 },
        frame: { borderWidth: 2, borderRadius: 0 },
        input: { fontWeight: '600' },
      }}
    />
  );
}
```

### Multiple

```tsx
import React, { useState } from 'react';
import { Block, Text } from '@plocks/ui';
import { DatePickerInput } from '@plocks/dates';

export function Demo() {
  const [value, setValue] = useState<Date[]>([]);

  return (
    <Block fullWidth>
      <DatePickerInput
        type="multiple"
        value={value}
        onChange={(next) => setValue((next as Date[]) || [])}
        label="Multiple dates"
        placeholder="Select dates"
        fullWidth
      />
      <Text size="sm" c="secondary">
        {value.length > 0
          ? `Selected: ${value.map((date) => date.toLocaleDateString()).join(', ')}`
          : 'Select one or more dates'}
      </Text>
    </Block>
  );
}
```

### Range

```tsx
import React, { useState } from 'react';
import { Block, Text } from '@plocks/ui';
import { DatePickerInput } from '@plocks/dates';

export function Demo() {
  const [value, setValue] = useState<[Date | null, Date | null] | null>(null);

  return (
    <Block fullWidth>
      <DatePickerInput
        type="range"
        value={value}
        onChange={(next) => setValue((next as [Date | null, Date | null]) || null)}
        label="Date range"
        placeholder="Select range"
        closeOnSelect
        fullWidth
      />
      <Text size="sm" c="secondary">
        {value && value[0] && value[1]
          ? `${value[0].toLocaleDateString()} – ${value[1].toLocaleDateString()}`
          : 'Select a start and end date'}
      </Text>
    </Block>
  );
}
```

### Validation

```tsx
import React, { useMemo, useState } from 'react';
import { Block, Text } from '@plocks/ui';
import { DatePickerInput } from '@plocks/dates';

export function Demo() {
  const [value, setValue] = useState<Date | null>(null);
  const [error, setError] = useState<string | undefined>();

  const today = useMemo(() => {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    return date;
  }, []);

  const handleChange = (next: Date | [Date | null, Date | null] | Date[] | null) => {
    const dateValue = next as Date | null;
    setValue(dateValue);

    if (dateValue && dateValue < today) {
      setError('Date cannot be in the past');
    } else {
      setError(undefined);
    }
  };

  return (
    <Block fullWidth>
      <DatePickerInput
        value={value}
        onChange={handleChange}
        placeholder="Select a future date"
        label="Future date"
        error={error}
        clearable
        fullWidth
        calendarProps={{
          minDate: today,
          highlightToday: true,
        }}
      />
      <Text size="sm" c="secondary">
        Past dates show the validation state
      </Text>
    </Block>
  );
}
```
