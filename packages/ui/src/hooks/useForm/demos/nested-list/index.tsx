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
