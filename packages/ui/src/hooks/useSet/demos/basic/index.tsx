import { Block, Button, Chip, Row, useSet } from '@plocks/ui';

const TAGS = ['react', 'native', 'web', 'expo'];

export function Demo() {
  const selected = useSet<string>(['react']);

  return (
    <Block align="flex-start">
      <Row gap="xs" wrap="wrap">
        {TAGS.map((tag) => (
          <Chip
            key={tag}
            checked={selected.has(tag)}
            onChange={(checked) => (checked ? selected.add(tag) : selected.delete(tag))}
          >
            {tag}
          </Chip>
        ))}
      </Row>
      <Button variant="ghost" onPress={() => selected.clear()}>Clear ({selected.size})</Button>
    </Block>
  );
}
