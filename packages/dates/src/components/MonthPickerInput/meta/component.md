---
name: MonthPickerInput
playground: true
category: dates
status: stable
since: 0.1.0
inherits: Shared field props (label, description, error, helperText, required, disabled, readOnly, size, radius, variant, labelProps, descriptionProps, placeholder, placeholderTextColor, clearable, startSection, endSection, startSectionProps, endSectionProps)
props:
  dropdownType: "'modal' (default) — a centered card; 'sheet' — a bottom sheet; 'popover' — anchored to the field on desktop web; or one per breakpoint, e.g. { base: 'sheet', md: 'popover' }"
  applyOnSubmit: "In a sheet or modal, hold the pick as a draft until Apply is pressed; dismissing discards it (default false)"
  applyLabel: "Label of the Apply button (default 'Apply')"
  cancelLabel: "Label of the Cancel button (default 'Cancel')"
  modalTitle: Title of the picker sheet / name of the popover
  withNativeLevelSelect: "Replace the month grid's year title with a year select (web native <select>; native keeps the title)"
  yearsSelectRange: "Inclusive [from, to] years offered by the year select, cut to minDate / maxDate (default: the displayed year ±50)"
  styles: Style overrides per named part (root, label, description, error, helperText, frame, input, startSection, endSection, pills, pill, dropdown) — an object, or a function of the theme and props; also settable for every instance through `theme.components.MonthPickerInput.styles`
---

MonthPickerInput opens a month picker from a form field.
