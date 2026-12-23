---
title: With useForm
category: basics
order: 20
tags: [form, useForm, nested, lists, validation]
highlightLines: []
status: stable
hidden: false
---

Pass the object from `useForm` as `form` and the `Form` keeps no state of its own: `Form.Field`, `Form.Input`, `Form.Error` and `Form.Submit` bind to the hook's store, field names can be nested paths (`team.name`, `members.0.email`), and each part re-renders only when its own value or error changes. `onSubmit` receives the validated values and a failed submit focuses the first invalid field.

## Which one to use

A plain `Form` (`initialValues`, `validationSchema`) is enough for a flat form of a few fields. Add `useForm` when you need nested objects or lists, a schema library, dirty tracking, control from outside the form (`form.setFieldValue`, `form.reset`, `form.insertListItem`), or a long form where typing must not re-render every field.

With `form`, initial values, validation and its timing belong to the hook (`initialValues`, `validate`, `validateInputOnChange`, `validateInputOnBlur`); the `Form`'s own `initialValues`, `validate`, `validateOnChange` and `validateOnBlur` are ignored. `validationSchema` and `Form.Field`'s `validation` / `validateWhen` still run, after the hook's rule for the same field. Errors show as soon as validation stores them (they do not wait for the field to be touched), and `errors` only has keys for failing fields.

`useFormContext()` keeps its shape (`values`, `errors`, `touched`, `isValid`, `setFieldValue`, `submitForm`, ...) and adds `form`, the hook object, so a custom field can use `form.getInputProps(path)` or `useFormField(form, path)`.
