import { Badge, CompareSlider, Flex, Text } from '@plocks/ui';

export function Demo() {
  return (
    <CompareSlider
      w={320}
      h={140}
      radius="md"
      dividerColor="primary"
      dividerWidth={3}
      aria-label="Draft compared with published"
      handle={({ value }) => <Badge>{`${Math.round(value)}%`}</Badge>}
      before={
        <Flex w={320} h={140} align="center" justify="center" bg="subtle">
          <Text fw="bold" c="muted">Draft</Text>
        </Flex>
      }
      after={
        <Flex w={320} h={140} align="center" justify="center" bg="primary">
          <Text fw="bold">Published</Text>
        </Flex>
      }
    />
  );
}
