import { CompareSlider, Image } from '@plocks/ui';

export function Demo() {
  return (
    <CompareSlider
      w={320}
      h={200}
      radius="md"
      aria-label="Mountains compared with desert"
      before={<Image src={require('../../../../assets/images/scene-mountains.png')} alt="Mountains" w={320} h={200} />}
      after={<Image src={require('../../../../assets/images/scene-desert.png')} alt="Desert" w={320} h={200} />}
    />
  );
}
