import { FileSize, Flex } from '@plocks/ui';

export function Demo() {
  return (
    <Flex direction="column" gap="xs">
      <FileSize value={0} />
      <FileSize value={1450} />
      <FileSize value={5_368_709} />
      <FileSize value={2_500_000_000} fw="semibold" />
    </Flex>
  );
}
