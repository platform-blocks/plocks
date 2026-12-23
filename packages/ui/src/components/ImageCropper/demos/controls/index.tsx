import { ImageCropper } from '@plocks/ui';

export function Demo() {
  return (
    <ImageCropper
      src={require('../../../../assets/images/scene-ocean.png')}
      aspectRatio={4 / 3}
      withControls
      withGrid
      radius="md"
      maw={420}
    />
  );
}
