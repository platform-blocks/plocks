import { Flex, Persona } from '@plocks/ui';

export function Demo() {
  return (
    <Flex gap="xl" align="center" wrap="wrap">
      <Persona name="Ada Lovelace" secondaryText="Staff Engineer" textPosition="after" />
      <Persona name="Ada Lovelace" secondaryText="Staff Engineer" textPosition="before" />
      <Persona name="Ada Lovelace" secondaryText="Staff Engineer" textPosition="below" />
    </Flex>
  );
}
