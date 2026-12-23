import { ImageCropper } from '@plocks/ui';

export function Demo() {
  return (
    <ImageCropper
      src={require('../../../../assets/images/scene-ocean.png')}
      aspectRatio={16 / 9}
      withGrid
      radius="md"
      maw={420}
    />
  );
}
