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
