import { Button, Editable, Text, useEditableContext } from '@plocks/ui';

function Counter() {
  const { value, editing } = useEditableContext();
  return editing ? <Text size="xs" c="muted">{value.length}/40</Text> : null;
}

export function Demo() {
  return (
    <Editable defaultValue="Team offsite" activationMode="none" w={320}>
      <Editable.Preview />
      <Editable.Input maxLength={40} />
      <Counter />
      <Editable.EditTrigger>
        <Button size="xs" variant="outline">Rename</Button>
      </Editable.EditTrigger>
      <Editable.SubmitTrigger>
        <Button size="xs">Save</Button>
      </Editable.SubmitTrigger>
    </Editable>
  );
}
