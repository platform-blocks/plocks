import { Block, RangeSlider, Slider } from '@plocks/ui';

export function Demo() {
  return (
    <Block fullWidth>
      <Slider label="Volume" defaultValue={40} withThumbHalo />
      <RangeSlider label="Price range" defaultValue={[20, 70]} thumbVariant="white" withThumbHalo />
    </Block>
  );
}
