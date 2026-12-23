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
