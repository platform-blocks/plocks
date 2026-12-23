import { Block, Row, Timer } from '@plocks/ui';

export function Demo() {
  return (
    <Timer interval={10}>
      <Block gap="md" align="flex-start">
        <Row>
          <Timer.Segment type="minutes" size={40} fw="700" />
          <Timer.Separator size={40} fw="700" />
          <Timer.Segment type="seconds" size={40} fw="700" />
          <Timer.Separator size={40} fw="700" c="muted">.</Timer.Separator>
          <Timer.Segment type="centiseconds" size={40} fw="700" c="muted" />
        </Row>
        <Row gap="sm">
          <Timer.Control action="toggle" />
          <Timer.Control action="reset" variant="ghost" />
        </Row>
      </Block>
    </Timer>
  );
}
