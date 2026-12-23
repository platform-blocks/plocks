import { ImageCropper } from '@plocks/ui';

export function Demo() {
  return (
    <ImageCropper
      src={require('../../../../assets/images/scene-ocean.png')}
      shape="circle"
      maxZoom={6}
      withControls
      maw={280}
    />
  );
}
