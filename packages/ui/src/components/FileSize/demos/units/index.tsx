import { FileSize, Flex } from '@plocks/ui';

export function Demo() {
  return (
    <Flex direction="column" gap="xs">
      <FileSize value={1_234_567} decimals={0} />
      <FileSize value={1_234_567} decimals={3} />
      <FileSize value={1_234_567} unitDisplay="long" />
      <FileSize value={1_234_567} locale="de-DE" />
    </Flex>
  );
}
