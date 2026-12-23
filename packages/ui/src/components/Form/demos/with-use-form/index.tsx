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
