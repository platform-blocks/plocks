import { Editable, Flex } from '@plocks/ui';

export function Demo() {
  return (
    <Flex direction="column" gap="md" w={280}>
      <Editable defaultValue="Press to edit" activationMode="press" />
      <Editable defaultValue="Press twice to edit" activationMode="doublePress" />
      <Editable defaultValue="Focus to edit" activationMode="focus" selectAllOnFocus />
    </Flex>
  );
}
