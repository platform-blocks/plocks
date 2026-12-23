---
name: Form
title: Form
category: input
tags: [form, fields, validation, submit]
playground: true
source: "@plocks/ui"
status: "stable"
since: 0.1.0
related:
  - "Input"
  - "Select"
  - "Checkbox"
props:
  children: Form fields and controls (typically Form.Field / Form.Submit)
  form: A form from useForm; the Form then binds to its store (nested paths, per-field renders) instead of keeping its own state
  initialValues: Initial field values keyed by field name
  validationSchema: Declarative validation rules per field
  onSubmit: Called with the collected values when the form is submitted
  validate: Custom validation function returning a map of field errors
  disabled: Disable all fields at once
  validateOnChange: Run validation as values change
  validateOnBlur: Run validation when a field is blurred
---

Form manages values, validation, and submission state for a group of inputs, on its own or bound to a `useForm` object passed as `form`.
