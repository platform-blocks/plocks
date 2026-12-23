import { ColorInput } from '@plocks/ui';

const SWATCHES = [
  '#E3F2FD', '#BBDEFB', '#90CAF9', '#64B5F6', '#42A5F5',
  '#2196F3', '#1E88E5', '#1976D2', '#1565C0', '#0D47A1',
];

export function Demo() {
  return <ColorInput label="Accent" defaultValue="#2196F3" swatches={SWATCHES} swatchesPerRow={5} />;
}
