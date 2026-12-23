import { NumberInput } from '@plocks/ui';

export function Demo() {
  return (
    <NumberInput
      label="Opacity"
      description="Shift + arrow: 10, Alt + arrow: 0.1"
      defaultValue={50}
      min={0}
      max={100}
      step={1}
      largeStep={10}
      smallStep={0.1}
      suffix="%"
      withControls
    />
  );
}
