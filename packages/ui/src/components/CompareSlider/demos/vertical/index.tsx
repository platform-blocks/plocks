import { CompareSlider, Image } from '@plocks/ui';

export function Demo() {
  return (
    <CompareSlider
      orientation="vertical"
      defaultValue={40}
      w={320}
      h={200}
      radius="md"
      aria-label="Aurora compared with lake"
      before={<Image src={require('../../../../assets/images/scene-aurora.png')} alt="Aurora" w={320} h={200} />}
      after={<Image src={require('../../../../assets/images/scene-lake.png')} alt="Lake" w={320} h={200} />}
    />
  );
}
