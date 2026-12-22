---
title: Basics
category: basics
order: 10
tags: [form, fields, validation]
status: stable
hidden: false
---

`Form` manages values, validation, and submission state. Give each `Form.Field` a `name` and put a `Form.Input` inside it (it binds to that field's value, change handler and error), then trigger submission with `Form.Submit`.

## Async validation and typed values

The latest validation response for a field wins. Editing a field, resetting the
form, or unmounting discards pending responses. Submit validates a snapshot and
will not submit it if a field changes before validation finishes. Duplicate
submits while validation or `onSubmit` is pending are ignored. A rejected custom
rule uses its configured error message; it does not accept an unchecked value.

`Form` infers values from `initialValues`. Use the same value type when reading
the context so field names and values stay linked:

```tsx
type Values = { email: string; seats: number };
const form = useFormContext<Values>();
form.setFieldValue('seats', 3); // a string or unknown field name is a type error
```
