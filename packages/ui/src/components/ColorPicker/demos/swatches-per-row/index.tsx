import { ColorPicker } from '@plocks/ui';

const SWATCHES = ['#0F172A', '#5F27CD', '#54A0FF', '#4ECDC4', '#96CEB4', '#FECA57', '#F8B500', '#FF6B6B'];

export function Demo() {
  return <ColorPicker defaultValue="#54A0FF" swatches={SWATCHES} swatchesPerRow={4} />;
}
