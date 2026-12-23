# Form

Form manages values, validation, and submission state for a group of inputs, on its own or bound to a `useForm` object passed as `form`.

## Metadata

- Import: `import { Form } from '@plocks/ui';`
- Since: 0.1.0
- Tags: form, fields, validation, submit
- Docs: https://plocks.dev/components/Form
- Source: https://github.com/platform-blocks/plocks/tree/main/packages/ui/src/components/Form

## Props

- `form`: UseFormReturn<T, Submitted> — A form from `useForm(...)`. When given, the `Form` keeps no state of its own: `Form.Field` / `Form.Input` / `Form.Error` / `Form.Submit` bind to that form's store (each re-renders only when its own slice changes), field names may be nested paths (`user.address.city`, `items.0.name`), and `onSubmit` receives the validated (and `transformValues`-mapped) values. Initial values, validation and validation timing then come from the `useForm` options: `initialValues`, `validate`, `validateOnChange` and `validateOnBlur` on the `Form` are ignored (`validationSchema` and `Form.Field`'s `validation` still apply, on top of the hook's `validate`).
- `initialValues`: T — Initial form values. Ignored with `form` (use `useForm({ initialValues })`).
- `validationSchema`: ValidationSchema<T> — Form validation schema
- `onSubmit`: (values: Submitted) => void | Promise<void> — Submit handler: called with the values once they are valid.
- `validate`: (values: T) => Record<string, string> | Promise<Record<string, string>> — Validation handler. Ignored with `form` (use `useForm({ validate })`).
- `disabled`: boolean — Whether form is disabled
- `validateOnChange`: boolean — Whether to validate on change. Ignored with `form` (use `useForm({ validateInputOnChange })`).
- `validateOnBlur`: boolean — Whether to validate on blur. Ignored with `form` (use `useForm({ validateInputOnBlur })`).
- `children` (required): React.ReactNode — Children components
- `w`: DimensionProp — Width
- `h`: DimensionProp — Height
- `miw`: DimensionProp — Minimum width
- `maw`: DimensionProp — Maximum width
- `mih`: DimensionProp — Minimum height
- `mah`: DimensionProp — Maximum height
- `bg`: ThemeColor — Background: a `theme.backgrounds` token (`'surface'`, `'subtle'`, `'elevated'`…), a palette name (its subtle tint), `'primary.5'` shade syntax, or any CSS color.
- `opacity`: number — Opacity, `0`–`1`

Also accepts the shared props — base (`style` `testID`), spacing (`m` `mt` `mr` `mb` `ml` `mx` `my` `p` `pt` `pr` `pb` `pl` `px` `py`), visibility (`lightHidden` `darkHidden` `hiddenFrom` `visibleFrom`): https://plocks.dev/llms/guides/shared-props.md

## Sub-components

### Form.Field

- `name`: string — Field name (binds the field to the enclosing `Form`). With `<Form form={...}>` it may be a nested path (`user.address.city`, `items.0.name`).
- `dependsOn`: FormFieldDependency[] — Field dependencies for conditional logic
- `validateWhen`: { field: string; condition: (value: unknown, formValues: FormValues) => boolean; } — Only validate this field (its `validation` rules) while the condition holds.
- `validation`: ValidationRule[] — Validation rules for this field, added to the form's `validationSchema`.
- `label`: React.ReactNode — Label rendered above (or beside) the field.
- `description`: React.ReactNode — Description rendered under the label.
- `error`: React.ReactNode — Error message. Defaults to the form's error for `name` once touched (when a label is shown).
- `helperText`: React.ReactNode — Helper text under the field when there is no error.
- `required`: boolean — Marks the field required.
- `labelPosition`: 'top' | 'start' | 'end' — Where the label goes. `'start'` / `'end'` put it beside the field (logical: they follow the reading direction).
- `children` (required): React.ReactNode — Children components
- `w`: DimensionProp — Width
- `h`: DimensionProp — Height
- `miw`: DimensionProp — Minimum width
- `maw`: DimensionProp — Maximum width
- `mih`: DimensionProp — Minimum height
- `mah`: DimensionProp — Maximum height
- `bg`: ThemeColor — Background: a `theme.backgrounds` token (`'surface'`, `'subtle'`, `'elevated'`…), a palette name (its subtle tint), `'primary.5'` shade syntax, or any CSS color.
- `opacity`: number — Opacity, `0`–`1`
- `styles`: StylesProp<Slot, Props> — Style overrides for the component's named parts. Applied after the component's own styles, and after `theme.components[name].styles`.

Also accepts the shared props — base (`style` `testID`), spacing (`m` `mt` `mr` `mb` `ml` `mx` `my` `p` `pt` `pr` `pb` `pl` `px` `py`), visibility (`lightHidden` `darkHidden` `hiddenFrom` `visibleFrom`): https://plocks.dev/llms/guides/shared-props.md

### Form.Input

- `flex`: number — Flex factor for an input placed beside buttons or icons.
- `inputColor`: string — Color of the editable text.
- `inputFontSize`: number — Editable text size in pixels.
- `id`: string — Id of the TextInput (DOM `id` on web, `nativeID` on native); label/error ids derive from it. Generated when omitted.
- `focused`: boolean — Force the focused look regardless of real focus.
- `textInputProps`: ExtendedTextInputProps — Additional TextInput props.
- `inputRef`: React.Ref<TextInput> — Extra ref to the TextInput; merged with `ref`.
- `secureTextEntry`: boolean — Force secure entry regardless of type.
- `containerProps`: Omit<ViewProps, 'style' | 'testID' | 'children'> — Props for the root `View` (gesture handlers, onLayout, ...).
- `w`: DimensionProp — Width
- `h`: DimensionProp — Height
- `miw`: DimensionProp — Minimum width
- `maw`: DimensionProp — Maximum width
- `mih`: DimensionProp — Minimum height
- `mah`: DimensionProp — Maximum height
- `bg`: ThemeColor — Background: a `theme.backgrounds` token (`'surface'`, `'subtle'`, `'elevated'`…), a palette name (its subtle tint), `'primary.5'` shade syntax, or any CSS color.
- `opacity`: number — Opacity, `0`–`1`

Plus the `Input` props (`type` `validation` `autoComplete` `keyboardType` `multiline` `numberOfLines` `minLines` `maxLines` `maxLength` `autoCapitalize` `autoCorrect` `autoFocus` `returnKeyType` `blurOnSubmit` `selectTextOnFocus` `textContentType` `textAlign` `spellCheck` `inputMode` `enterKeyHint` `selectionColor` `showSoftInputOnFocus` `editable`): https://plocks.dev/llms/components/Input.md

Also accepts the shared props — field (`label` `description` `error` `success` `helperText` `required` `withAsterisk` `disabled` `readOnly` `size` `radius` `variant` `name` `accessibilityLabel` `accessibilityHint` `keyboardFocusId` `labelProps` `descriptionProps` `onFocus` `onBlur`), text field (`value` `defaultValue` `onChangeText` `placeholder` `placeholderTextColor` `clearable` `clearButtonLabel` `onClear` `debounceMs` `onEnter` `startSection` `endSection` `startSectionProps` `endSectionProps`), base (`style` `testID`), spacing (`m` `mt` `mr` `mb` `ml` `mx` `my` `p` `pt` `pr` `pb` `pl` `px` `py`), sizing (`fullWidth`), visibility (`lightHidden` `darkHidden` `hiddenFrom` `visibleFrom`), disclaimer (`disclaimer` `disclaimerProps`): https://plocks.dev/llms/guides/shared-props.md

### Form.Submit

- `children` (required): React.ReactNode — Submit button content
- `w`: DimensionProp — Width
- `h`: DimensionProp — Height
- `miw`: DimensionProp — Minimum width
- `maw`: DimensionProp — Maximum width
- `mih`: DimensionProp — Minimum height
- `mah`: DimensionProp — Maximum height
- `bg`: ThemeColor — Background: a `theme.backgrounds` token (`'surface'`, `'subtle'`, `'elevated'`…), a palette name (its subtle tint), `'primary.5'` shade syntax, or any CSS color.
- `opacity`: number — Opacity, `0`–`1`
- `styles`: StylesProp<Slot, Props> — Style overrides for the component's named parts. Applied after the component's own styles, and after `theme.components[name].styles`.

Plus the `Button` props (`onPressIn` `onPressOut` `onHoverIn` `onHoverOut` `onLongPress` `onLayout` `variant` `color` `size` `disabled` `loading` `loadingTitle` `fullWidth` `flex` `textColor` `icon` `startSection` `endSection` `tooltip` `transitionDuration` `accessibilityLabel` `accessibilityHint` `labelProps`): https://plocks.dev/llms/components/Button.md

Also accepts the shared props — base (`style` `testID`), spacing (`m` `mt` `mr` `mb` `ml` `mx` `my` `p` `pt` `pr` `pb` `pl` `px` `py`), `radius`, `shadow`, visibility (`lightHidden` `darkHidden` `hiddenFrom` `visibleFrom`): https://plocks.dev/llms/guides/shared-props.md

## Related hooks

- `useFormContext<T extends FormValues = FormValues,>(): FormContextValue<T>` — Returns the enclosing `Form`'s state and actions (`values`, `errors`, `touched`, `isSubmitting`, `isValid`, `setFieldValue`, `getFieldProps`, `submitForm`, `resetForm`, …) for custom fields and buttons, and throws outside a `Form` — use `useOptionalFormContext()` for a non-throwing read.
- `useOptionalFormContext<T extends FormValues = FormValues,>(): FormContextValue<T> | null` — Returns the enclosing `Form`'s state and actions, or `null` outside one — the non-throwing variant of `useFormContext()`, for inputs that bind to a `Form` when there is one and work standalone otherwise.

## Types

```ts
export type ValidationSchema<T extends FormValues = FormValues> = Partial<Record<Extract<keyof T, string>, ValidationRule[]>>;

export interface FormFieldDependency {
  field: string;
  condition: (value: unknown, formValues: FormValues) => boolean;
  action: 'show' | 'hide' | 'enable' | 'disable' | 'require';
}

export type FormValues = Record<string, any>;
```

## Examples

### Basics

`Form` manages values, validation, and submission state. Give each `Form.Field` a `name` and put a `Form.Input` inside it (it binds to that field's value, change handler and error), then trigger submission with `Form.Submit`. ## Async validation and typed values The latest validation response for a field wins. Editing a field, resetting the form, or unmounting discards pending responses. Submit validates a snapshot and will not submit it if a field changes before validation finishes. Duplicate submits while validation or `onSubmit` is pending are ignored. A rejected custom rule uses its configured error message; it does not accept an unchecked value. `Form` infers values from `initialValues`. Use the same value type when reading the context so field names and values stay linked: ```tsx type Values = { email: string; seats: number }; const form = useFormContext<Values>(); form.setFieldValue('seats', 3); // a string or unknown field name is a type error ```

```tsx
import { Block, Form } from '@plocks/ui';

export function Demo() {
  return (
    <Form
      initialValues={{ name: '', email: '' }}
      onSubmit={(values) => console.log('submit', values)}
    >
      <Block style={{ width: '100%', maxWidth: 400 }}>
        <Form.Field name="name">
          <Form.Input label="Full name" placeholder="Ada Lovelace" />
        </Form.Field>
        <Form.Field name="email">
          <Form.Input label="Email" placeholder="ada@example.com" />
        </Form.Field>
        <Form.Submit>Create account</Form.Submit>
      </Block>
    </Form>
  );
}
```

### With useForm

Pass the object from `useForm` as `form` and the `Form` keeps no state of its own: `Form.Field`, `Form.Input`, `Form.Error` and `Form.Submit` bind to the hook's store, field names can be nested paths (`team.name`, `members.0.email`), and each part re-renders only when its own value or error changes. `onSubmit` receives the validated values and a failed submit focuses the first invalid field. ## Which one to use A plain `Form` (`initialValues`, `validationSchema`) is enough for a flat form of a few fields. Add `useForm` when you need nested objects or lists, a schema library, dirty tracking, control from outside the form (`form.setFieldValue`, `form.reset`, `form.insertListItem`), or a long form where typing must not re-render every field. With `form`, initial values, validation and its timing belong to the hook (`initialValues`, `validate`, `validateInputOnChange`, `validateInputOnBlur`); the `Form`'s own `initialValues`, `validate`, `validateOnChange` and `validateOnBlur` are ignored. `validationSchema` and `Form.Field`'s `validation` / `validateWhen` still run, after the hook's rule for the same field. Errors show as soon as validation stores them (they do not wait for the field to be touched), and `errors` only has keys for failing fields. `useFormContext()` keeps its shape (`values`, `errors`, `touched`, `isValid`, `setFieldValue`, `submitForm`, ...) and adds `form`, the hook object, so a custom field can use `form.getInputProps(path)` or `useFormField(form, path)`.

```tsx
import { Button, Column, Form, isEmail, isNotEmpty, useForm, useWatchValue } from '@plocks/ui';

export function Demo() {
  const form = useForm({
    initialValues: { team: { name: '' }, members: [{ email: '' }] },
    validate: {
      team: { name: isNotEmpty('Name the team') },
      members: { email: isEmail('Enter a valid email') },
    },
    validateInputOnBlur: true,
  });
  const members = useWatchValue(form, 'members');

  return (
    <Form form={form} onSubmit={(values) => console.log('submit', values)} w="100%" maw={400}>
      <Column gap="sm">
        <Form.Field name="team.name" label="Team name">
          <Form.Input placeholder="Analytical Engines" />
        </Form.Field>
        {members.map((_, index) => (
          <Form.Field key={index} name={`members.${index}.email`} label={`Member ${index + 1}`}>
            <Form.Input placeholder="ada@example.com" />
          </Form.Field>
        ))}
        <Button variant="outline" onPress={() => form.insertListItem('members', { email: '' })}>
          Add member
        </Button>
        <Form.Submit>Create team</Form.Submit>
      </Column>
    </Form>
  );
}
```

### Styles API

`Form.Field` takes `styles` for the frame it draws: `root`, `label`, `description`, `error` and `helperText`. Set the same object on `theme.components.FormField.styles` to restyle every field; `Form.Input` takes the `Input` parts.

```tsx
import { Form } from '@plocks/ui';

export function Demo() {
  return (
    <Form initialValues={{ callSign: '' }}>
      <Form.Field
        name="callSign"
        label="Call sign"
        helperText="Shown on the mission roster"
        styles={{
          label: { textTransform: 'uppercase', letterSpacing: 1 },
          helperText: { fontStyle: 'italic' },
        }}
      >
        <Form.Input placeholder="Eagle" styles={{ frame: { borderWidth: 2, borderRadius: 0 } }} />
      </Form.Field>
    </Form>
  );
}
```
