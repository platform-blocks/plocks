import { CompareSlider, Image } from '@plocks/ui';

export function Demo() {
  return (
    <CompareSlider
      trackOnHover
      withHandle={false}
      w={320}
      h={200}
      radius="md"
      aria-label="Forest compared with meadow"
      before={<Image src={require('../../../../assets/images/scene-forest.png')} alt="Forest" w={320} h={200} />}
      after={<Image src={require('../../../../assets/images/scene-meadow.png')} alt="Meadow" w={320} h={200} />}
    />
  );
}
