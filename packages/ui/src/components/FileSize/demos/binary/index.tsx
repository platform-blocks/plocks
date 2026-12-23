import { FileSize, Flex } from '@plocks/ui';

export function Demo() {
  return (
    <Flex direction="column" gap="xs">
      <FileSize value={1_048_576} />
      <FileSize value={1_048_576} binary />
    </Flex>
  );
}
