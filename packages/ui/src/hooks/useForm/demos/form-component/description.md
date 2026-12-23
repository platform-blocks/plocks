---
title: With the Form component
category: basics
order: 60
tags: [forms, Form, fields, submit]
status: stable
hidden: false
---

Pass the form to `<Form form={form}>` to get labelled fields and a submit button without wiring each input: `Form.Field` and `Form.Input` bind by path, `Form.Submit` follows the submitting and valid state, and a failed submit focuses the first invalid field. Inside it, `useFormContext().form` returns the same form object for custom fields.
