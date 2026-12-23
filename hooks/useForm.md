# useForm

Manage form values, validation, errors, touched and dirty state headlessly, with nested paths, list helpers and per-field subscriptions so typing in one input re-renders only that input; bind inputs yourself with `FormController` / `getInputProps`, or pass the form to `<Form form={form}>` to drive `Form.Field`, `Form.Input` and `Form.Submit` from it.

## Metadata

- Import: `import { useForm } from '@plocks/ui';`
- Since: 0.5.0
- Tags: forms, validation, state, nested, lists, schema
- Docs: https://plocks.dev/hooks/useForm
- Source: https://github.com/platform-blocks/plocks/tree/main/packages/ui/src/form/useForm.ts

## Definition

```ts
export function useForm<Values extends FormValues = FormValues, Transformed = Values>(options: UseFormOptions<Values, Transformed> = {}): UseFormReturn<Values, Transformed>;
```

## Examples

### Login form

Bind each input with `FormController` and submit through `form.onSubmit`, which validates first. Values are uncontrolled, so typing in one field re-renders only that field.

```tsx
import { Button, Checkbox, Column, FormController, Input, PasswordInput, isEmail, isNotEmpty, useForm } from '@plocks/ui';

export function Demo() {
  const form = useForm({
    initialValues: { email: '', password: '', remember: false },
    validate: {
      email: isEmail('Enter a valid email'),
      password: isNotEmpty('Enter your password'),
    },
  });

  return (
    <Column gap="sm" w="100%" maw={400}>
      <FormController form={form} name="email">
        {(field) => <Input label="Email" placeholder="ada@example.com" {...field.inputProps} />}
      </FormController>
      <FormController form={form} name="password">
        {(field) => <PasswordInput label="Password" {...field.inputProps} />}
      </FormController>
      <FormController form={form} name="remember" type="checkbox">
        {(field) => <Checkbox label="Remember me" {...field.inputProps} />}
      </FormController>
      <Button loading={form.submitting} onPress={form.onSubmit((values) => console.log('submit', values))}>
        Sign in
      </Button>
    </Column>
  );
}
```

### Nested and list fields

Fields are addressed by dotted paths such as `team.name` and `members.1.email`. The list helpers keep each item's errors attached to it when items are added or removed.

```tsx
import { Button, Column, FormController, Input, Row, isEmail, isNotEmpty, useForm, useWatchValue } from '@plocks/ui';

export function Demo() {
  const form = useForm({
    initialValues: { team: { name: '' }, members: [{ email: '' }] },
    validate: {
      team: { name: isNotEmpty('Name the team') },
      members: { email: isEmail('Enter a valid email') },
    },
  });
  const members = useWatchValue(form, 'members');

  return (
    <Column gap="sm" w="100%" maw={400}>
      <FormController form={form} name="team.name">
        {(field) => <Input label="Team name" {...field.inputProps} />}
      </FormController>
      {members.map((_, index) => (
        <Row key={index} gap="xs" align="flex-end">
          <FormController form={form} name={`members.${index}.email`}>
            {(field) => <Input label={`Member ${index + 1}`} placeholder="Email" {...field.inputProps} />}
          </FormController>
          <Button variant="outline" onPress={() => form.removeListItem('members', index)}>Remove</Button>
        </Row>
      ))}
      <Button variant="outline" onPress={() => form.insertListItem('members', { email: '' })}>Add member</Button>
      <Button onPress={form.onSubmit((values) => console.log('submit', values))}>Create team</Button>
    </Column>
  );
}
```

### Conditional validation

`when(condition, rule)` applies a rule only while the condition holds: the company name is required only for business accounts.

```tsx
import { Button, Column, FormController, Input, Switch, isNotEmpty, useForm, when } from '@plocks/ui';

export function Demo() {
  const form = useForm({
    initialValues: { name: '', business: false, company: '' },
    validate: {
      name: isNotEmpty('Enter your name'),
      company: when((values) => values.business, isNotEmpty('Enter the company name')),
    },
  });

  return (
    <Column gap="sm" w="100%" maw={400}>
      <FormController form={form} name="name">
        {(field) => <Input label="Name" {...field.inputProps} />}
      </FormController>
      <FormController form={form} name="business" type="switch">
        {(field) => <Switch label="Business account" {...field.inputProps} />}
      </FormController>
      <FormController form={form} name="company">
        {(field) => <Input label="Company" {...field.inputProps} />}
      </FormController>
      <Button onPress={form.onSubmit((values) => console.log('submit', values))}>Continue</Button>
    </Column>
  );
}
```

### Schema validation

Pass any Standard Schema (Zod, Valibot, ArkType, or a hand-written one as here) to `schemaResolver`, or directly as `validate`. Issue paths become dotted field paths.

```tsx
import { Button, Column, FormController, Input, schemaResolver, useForm, type StandardSchemaV1 } from '@plocks/ui';

interface Values {
  username: string;
  profile: { website: string };
}

// Any Standard Schema works here; this one is written by hand.
const schema: StandardSchemaV1<Values> = {
  '~standard': {
    version: 1,
    vendor: 'demo',
    validate: (input) => {
      const value = input as Values;
      const issues = [];
      if (value.username.length < 3) issues.push({ message: 'At least 3 characters', path: ['username'] });
      if (!/^https?:\/\//.test(value.profile.website)) issues.push({ message: 'Start with http:// or https://', path: ['profile', 'website'] });
      return issues.length ? { issues } : { value };
    },
  },
};

export function Demo() {
  const form = useForm<Values>({
    initialValues: { username: '', profile: { website: '' } },
    validate: schemaResolver(schema),
    validateInputOnBlur: true,
  });

  return (
    <Column gap="sm" w="100%" maw={400}>
      <FormController form={form} name="username">
        {(field) => <Input label="Username" {...field.inputProps} />}
      </FormController>
      <FormController form={form} name="profile.website">
        {(field) => <Input label="Website" placeholder="https://" {...field.inputProps} />}
      </FormController>
      <Button onPress={form.onSubmit((values) => console.log('submit', values))}>Save</Button>
    </Column>
  );
}
```

### Focus the first invalid field

The second argument of `form.onSubmit` receives the errors, and `form.focusInput(path)` focuses the input bound to a path.

```tsx
import { Button, Column, FormController, Input, isEmail, isNotEmpty, useForm } from '@plocks/ui';

export function Demo() {
  const form = useForm({
    initialValues: { firstName: '', lastName: '', email: '' },
    validate: {
      firstName: isNotEmpty('Enter your first name'),
      lastName: isNotEmpty('Enter your last name'),
      email: isEmail('Enter a valid email'),
    },
  });

  const submit = form.onSubmit(
    (values) => console.log('submit', values),
    (errors) => form.focusInput(Object.keys(errors)[0])
  );

  return (
    <Column gap="sm" w="100%" maw={400}>
      <FormController form={form} name="firstName">
        {(field) => <Input label="First name" {...field.inputProps} />}
      </FormController>
      <FormController form={form} name="lastName">
        {(field) => <Input label="Last name" {...field.inputProps} />}
      </FormController>
      <FormController form={form} name="email">
        {(field) => <Input label="Email" {...field.inputProps} />}
      </FormController>
      <Button onPress={submit}>Submit</Button>
    </Column>
  );
}
```

### With the Form component

Pass the form to `<Form form={form}>` to get labelled fields and a submit button without wiring each input: `Form.Field` and `Form.Input` bind by path, `Form.Submit` follows the submitting and valid state, and a failed submit focuses the first invalid field. Inside it, `useFormContext().form` returns the same form object for custom fields.

```tsx
import { Column, Form, isEmail, isNotEmpty, useForm } from '@plocks/ui';

export function Demo() {
  const form = useForm({
    initialValues: { account: { email: '', password: '' } },
    validate: {
      account: {
        email: isEmail('Enter a valid email'),
        password: isNotEmpty('Enter your password'),
      },
    },
  });

  return (
    <Form form={form} onSubmit={(values) => console.log('submit', values)} w="100%" maw={400}>
      <Column gap="sm">
        <Form.Field name="account.email" label="Email">
          <Form.Input placeholder="ada@example.com" />
        </Form.Field>
        <Form.Field name="account.password" label="Password">
          <Form.Input secureTextEntry />
        </Form.Field>
        <Form.Submit>Sign in</Form.Submit>
      </Column>
    </Form>
  );
}
```
