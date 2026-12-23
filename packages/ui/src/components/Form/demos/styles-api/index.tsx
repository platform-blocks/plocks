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
