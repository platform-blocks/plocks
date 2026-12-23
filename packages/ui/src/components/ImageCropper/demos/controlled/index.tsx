import { useState } from 'react';
import { Column, ImageCropper, Slider } from '@plocks/ui';

export function Demo() {
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);

  return (
    <Column gap="md" maw={420}>
      <ImageCropper
        src={require('../../../../assets/images/scene-ocean.png')}
        aspectRatio={3 / 2}
        zoom={zoom}
        onZoomChange={setZoom}
        rotation={rotation}
        onRotationChange={setRotation}
      />
      <Slider label="Zoom" value={zoom} onChange={setZoom} min={1} max={4} step={0.01} />
      <Slider label="Straighten" value={rotation} onChange={setRotation} min={-45} max={45} step={1} />
    </Column>
  );
}
