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
