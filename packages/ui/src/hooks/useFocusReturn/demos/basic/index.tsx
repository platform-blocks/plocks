import { Block, Button, Input, useDisclosure, useFocusReturn } from '@plocks/ui';

export function Demo() {
  const [opened, { open, close }] = useDisclosure(false);
  useFocusReturn({ opened });

  return (
    <Block align="flex-start">
      <Button onPress={open}>Edit name</Button>
      {opened ? (
        <Block>
          <Input label="Name" autoFocus />
          <Button variant="outline" onPress={close}>Done</Button>
        </Block>
      ) : null}
    </Block>
  );
}
