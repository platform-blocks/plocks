import { Flex, Persona } from '@plocks/ui';

export function Demo() {
  return (
    <Flex direction="column" gap="md">
      <Persona name="Ada Lovelace" secondaryText="Available" presence="available" />
      <Persona name="Grace Hopper" secondaryText="Away" presence="away" />
      <Persona name="Alan Turing" secondaryText="Busy" presence="busy" />
      <Persona name="Katherine Johnson" secondaryText="Do not disturb" presence="do-not-disturb" />
      <Persona name="Linus Torvalds" secondaryText="Offline" presence="offline" />
      <Persona name="Margaret Hamilton" secondaryText="Out of office" presence={{ status: 'away', outOfOffice: true }} />
    </Flex>
  );
}
