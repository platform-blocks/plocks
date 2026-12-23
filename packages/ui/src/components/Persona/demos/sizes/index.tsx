import { Flex, Persona } from '@plocks/ui';

export function Demo() {
  return (
    <Flex direction="column" gap="md">
      <Persona size="xs" name="Ada Lovelace" secondaryText="Staff Engineer" presence="available" />
      <Persona size="sm" name="Ada Lovelace" secondaryText="Staff Engineer" presence="available" />
      <Persona size="md" name="Ada Lovelace" secondaryText="Staff Engineer" presence="available" />
      <Persona size="lg" name="Ada Lovelace" secondaryText="Staff Engineer" presence="available" />
      <Persona size="xl" name="Ada Lovelace" secondaryText="Staff Engineer" presence="available" />
    </Flex>
  );
}
