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
