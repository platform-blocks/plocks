# MonthPickerInput

MonthPickerInput opens a month picker from a form field.

## Metadata

- Import: `import { MonthPickerInput } from '@plocks/dates';`
- Install: `npm install @plocks/dates` — a separate package from `@plocks/ui`
- Since: 0.1.0
- Docs: https://plocks.dev/components/MonthPickerInput
- Source: https://github.com/platform-blocks/plocks/tree/main/packages/dates/src/components/MonthPickerInput

## Props

- `value`: Date | null — Controlled value for the selected month
- `defaultValue`: Date | null — Default month when uncontrolled
- `onChange`: (value: Date | null) => void — Called when the month selection changes
- `locale`: string = 'en-US' — Locale used for formatting the input value
- `formatOptions`: Intl.DateTimeFormatOptions — Intl format options for rendering the selected month
- `formatValue`: (value: Date) => string — Custom formatter for the input value; overrides locale/formatOptions
- `closeOnSelect`: boolean = true — Close the picker after selecting a month
- `withNativeLevelSelect`: boolean — Replace the year title with a year select (web; see MonthPicker).
- `yearsSelectRange`: [number, number] — Inclusive `[from, to]` years of the year select (see MonthPicker).
- `monthPickerProps`: Partial<Omit<MonthPickerProps, 'value'>> — Additional props forwarded to MonthPicker (except value)
- `modalTitle`: string = 'Select month' — Title of the picker sheet / name of the popover.
- `onOpen`: () => void — Called when the picker opens
- `onClose`: () => void — Called when the picker closes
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

## Examples

### Basics

MonthPickerInput opens a month picker from a form field.

```tsx
import React, { useState } from 'react';
import { Block, Text } from '@plocks/ui';
import { MonthPickerInput } from '@plocks/dates';

export function Demo() {
  const [value, setValue] = useState<Date | null>(null);

  return (
    <Block fullWidth>
      <MonthPickerInput
        value={value}
        onChange={setValue}
        label="Billing cycle"
        placeholder="Select a month"
        clearable
        fullWidth
      />
      <Text size="sm" c="secondary">
        {value
          ? value.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
          : 'No month selected'}
      </Text>
    </Block>
  );
}
```

### Variants

Compare the default, filled, outline, and unstyled field shells on MonthPickerInput.

```tsx
import { Column } from '@plocks/ui';
import { MonthPickerInput } from '@plocks/dates';

const variants = ['default', 'filled', 'outline', 'unstyled'] as const;

export function Demo() {
  return (
    <Column gap="md" fullWidth>
      {variants.map(variant => (
        <MonthPickerInput key={variant} variant={variant} label={`${variant} variant`} placeholder="Choose a month" />
      ))}
    </Column>
  );
}
```

### Styles API

`styles` targets the month picker input's named parts: `root`, `label`, `description`, `error`, `helperText`, `frame`, `input`, `startSection`, `endSection`, `pills`, `pill` and `dropdown`. Set the same object on `theme.components.MonthPickerInput.styles` to restyle every month picker input.

```tsx
import { MonthPickerInput } from '@plocks/dates';

export function Demo() {
  return (
    <MonthPickerInput
      label="Launch month"
      styles={{
        label: { textTransform: 'uppercase', letterSpacing: 1 },
        frame: { borderWidth: 2, borderRadius: 0 },
        input: { fontWeight: '600' },
      }}
    />
  );
}
```
