import { Accordion, Block, Button, Row, useAccordion } from '@plocks/ui';
import { knowledgeBase } from '../data';

export function Demo() {
  const accordion = useAccordion();

  return (
    <Block fullWidth gap="sm">
      <Row gap="sm">
        <Button size="sm" variant="outline" onPress={accordion.expandAll}>
          Expand all
        </Button>
        <Button size="sm" variant="outline" onPress={accordion.collapseAll}>
          Collapse all
        </Button>
      </Row>
      <Accordion type="multiple" items={knowledgeBase} controller={accordion} />
    </Block>
  );
}
