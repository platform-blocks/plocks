import { Block, Slider } from '@plocks/ui';

const THUMB_VARIANTS = ['default', 'filled', 'white'] as const;

export function Demo() {
  return (
    <Block fullWidth>
      {THUMB_VARIANTS.map((thumbVariant) => (
        <Slider key={thumbVariant} label={thumbVariant} thumbVariant={thumbVariant} defaultValue={40} />
      ))}
    </Block>
  );
}
