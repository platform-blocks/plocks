---
name: TimePickerInput
playground: true
category: dates
status: stable
since: 0.1.0
props:
  value: Controlled time value (TimePickerValue or null)
  defaultValue: Initial value when uncontrolled
  onChange: Fired when the time changes; emits null when cleared
  format: '12 | 24'
  withSeconds: Render a seconds column
  minuteStep: Increment between selectable minutes
  secondStep: Increment between selectable seconds
  allowInput: Allow typing a time directly into the field (commits once the text is a complete time; an incomplete entry reverts on blur). Without it the field is a button that opens the panel
  autoClose: Close the panel as soon as the last column is picked
  panelWidth: Width of the sheet holding the panel
  presets: "Preset times as quick-pick buttons in the panel — 24-hour 'HH:mm' / 'HH:mm:ss' strings, or { label, values }[] groups. Picking one sets the value; the matching preset is aria-pressed"
  closeDropdownOnPresetSelect: "Close the panel when a preset is picked (default false)"
  dropdownType: "'modal' (default) — a centered card; 'sheet' — a bottom sheet; 'popover' — anchored to the field on desktop web; or one per breakpoint, e.g. { base: 'sheet', md: 'popover' }"
  applyOnSubmit: "In a sheet or modal, hold the picked time as a draft until Apply is pressed; dismissing discards it (default false)"
  applyLabel: "Label of the Apply button (default 'Apply')"
  cancelLabel: "Label of the Cancel button (default 'Cancel')"
  pickerButtonLabel: Accessible label of the clock button that opens the panel (default "Choose time")
  required: Mark the field required (announced, asterisk)
  label: Label rendered above the field (ReactNode, default "Time")
  description: Helper text shown beneath the label
  placeholder: Placeholder text shown when there is no value
  helperText: Helper text shown beneath the input
  error: Error message
  disabled: Disable the input
  clearable: Show a clear button when a value is selected
  labelProps: Override props applied to the label `<Text>`
  descriptionProps: Override props applied to the description `<Text>`
  placeholderTextColor: Override the placeholder color
  startSectionProps: View props applied to the startSection wrapper
  endSectionProps: View props applied to the endSection wrapper (clock icon by default)
  styles: Style overrides per named part (root, label, description, error, helperText, frame, input, startSection, endSection, dropdown) — an object, or a function of the theme and props; also settable for every instance through `theme.components.TimePickerInput.styles`
---

TimePickerInput opens a time picker from a form field and displays the selected time.
