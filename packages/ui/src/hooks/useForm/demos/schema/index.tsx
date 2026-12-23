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
