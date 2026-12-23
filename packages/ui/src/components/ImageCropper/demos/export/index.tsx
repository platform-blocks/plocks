import { useRef, useState } from 'react';
import { Button, Column, ImageCropper, Text } from '@plocks/ui';
import type { CropRect, ImageCropperRef } from '@plocks/ui';

export function Demo() {
  const cropper = useRef<ImageCropperRef>(null);
  const [crop, setCrop] = useState<CropRect | null>(null);
  const [result, setResult] = useState('');

  const save = async () => {
    try {
      const file = await cropper.current!.toFile({ type: 'image/jpeg', width: 512 });
      setResult(`${file.width} × ${file.height} saved`);
    } catch (error) {
      setResult((error as Error).message);
    }
  };

  return (
    <Column gap="sm" maw={420}>
      <ImageCropper
        ref={cropper}
        src={require('../../../../assets/images/scene-ocean.png')}
        withControls
        onCropChange={setCrop}
      />
      <Text size="sm" c="muted" ff="monospace">
        {crop ? `x ${crop.x}  y ${crop.y}  ${crop.width} × ${crop.height}  ${crop.rotation}°` : ' '}
      </Text>
      <Button onPress={save}>Export</Button>
      {result ? <Text size="sm">{result}</Text> : null}
    </Column>
  );
}
