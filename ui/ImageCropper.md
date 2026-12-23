# ImageCropper

ImageCropper lets the user pan, zoom, rotate and flip an image inside a crop frame and reports the cropped region in source pixels.

## Metadata

- Import: `import { ImageCropper } from '@plocks/ui';`
- Since: 0.5.0
- Tags: image, crop, zoom, rotate, flip, avatar, upload
- Docs: https://plocks.dev/components/ImageCropper
- Source: https://github.com/platform-blocks/plocks/tree/main/packages/ui/src/components/ImageCropper

## Props

- `src` (required): string | ImageSourcePropType — The image: a uri string or a React Native image source (`require(...)`, `{ uri }`).
- `imageSize`: CropSize — The image's natural size in px, when already known (an image picker reports it). Skips measuring the image.
- `aspectRatio`: number = 1 — Width / height of the crop frame. `shape="circle"` always uses 1. @default 1
- `shape`: 'rect' | 'circle' = 'rect' — Shape of the crop frame. A circle dims the corners; the crop itself is its bounding square. @default 'rect'
- `zoom`: number — Zoom (controlled), where 1 is the smallest scale at which the image covers the frame.
- `defaultZoom`: number = 1 — Initial zoom (uncontrolled). @default 1
- `onZoomChange`: (zoom: number) => void — Called when the zoom changes (gesture, wheel, keyboard, slider).
- `minZoom`: number = 1 — Smallest zoom. @default 1
- `maxZoom`: number = 4 — Largest zoom. @default 4
- `rotation`: number — Rotation in degrees, clockwise (controlled). Any angle; the image is always scaled to keep the frame covered.
- `defaultRotation`: number = 0 — Initial rotation (uncontrolled). @default 0
- `onRotationChange`: (rotation: number) => void — Called when the rotation changes.
- `flip`: CropFlip — Mirroring (controlled).
- `defaultFlip`: CropFlip = {} — Initial mirroring (uncontrolled). @default {}
- `onFlipChange`: (flip: CropFlip) => void — Called when the mirroring changes.
- `withControls`: boolean = false — Show a toolbar under the image: rotate left / right, flip, a zoom slider and reset.
- `withGrid`: boolean = false — Show a rule-of-thirds grid while the image is being moved or zoomed. @default false
- `labels`: Partial<ImageCropperLabels> — Text of the controls and the crop area. Merged over the English defaults.
- `onCropChange`: (crop: CropRect) => void — Called with the crop (see `ref.getCrop()`) once the image is measured and whenever a change settles: at the end of a drag or pinch, and after each wheel, keyboard or toolbar step.
- `crossOrigin`: 'anonymous' | 'use-credentials' — CORS mode for loading the image; needed on web to export a cross-origin image (the server must send CORS headers, and `Vary: Origin` if it also serves the image without them, since the on-screen copy is fetched without CORS and a cached copy of that response cannot be exported).
- `radius`: RadiusInput — Corner radius of the crop area (a theme token or px).
- `disabled`: boolean = false — Ignore gestures, keys and the toolbar. @default false
- `onError`: (error: Error) => void — Called when the image cannot be measured or loaded.
- `w`: DimensionProp — Width
- `h`: DimensionProp — Height
- `miw`: DimensionProp — Minimum width
- `maw`: DimensionProp — Maximum width
- `mih`: DimensionProp — Minimum height
- `mah`: DimensionProp — Maximum height
- `bg`: ThemeColor — Background: a `theme.backgrounds` token (`'surface'`, `'subtle'`, `'elevated'`…), a palette name (its subtle tint), `'primary.5'` shade syntax, or any CSS color.
- `opacity`: number — Opacity, `0`–`1`

Also accepts the shared props — base (`style` `testID`), spacing (`m` `mt` `mr` `mb` `ml` `mx` `my` `p` `pt` `pr` `pb` `pl` `px` `py`), visibility (`lightHidden` `darkHidden` `hiddenFrom` `visibleFrom`): https://plocks.dev/llms/guides/shared-props.md

## Types

```ts
export interface CropSize {
  width: number;
  height: number;
}

export interface CropFlip {
  /** Mirrored left-to-right. */
  horizontal?: boolean;
  /** Mirrored top-to-bottom. */
  vertical?: boolean;
}

export interface ImageCropperLabels {
  /** Accessible name of the crop area. @default 'Image crop area' */
  cropArea: string;
  /** Zoom slider. @default 'Zoom' */
  zoom: string;
  /** Rotate 90° counter-clockwise. @default 'Rotate left' */
  rotateLeft: string;
  /** Rotate 90° clockwise. @default 'Rotate right' */
  rotateRight: string;
  /** Mirror left-to-right. @default 'Flip horizontally' */
  flipHorizontal: string;
  /** Mirror top-to-bottom. @default 'Flip vertically' */
  flipVertical: string;
  /** Undo every adjustment. @default 'Reset' */
  reset: string;
}

export interface CropRect {
  /** Left edge of the rectangle. */
  x: number;
  /** Top edge of the rectangle. */
  y: number;
  /** Width of the rectangle. */
  width: number;
  /** Height of the rectangle. */
  height: number;
  /** Clockwise rotation to apply before cutting, 0 to below 360. */
  rotation: number;
  /** Mirror the source left-to-right before rotating. */
  flipHorizontal: boolean;
  /** Mirror the source top-to-bottom before rotating. */
  flipVertical: boolean;
}
```

## Examples

### Basics

Drag to pan and pinch (or use the wheel on web) to zoom; the image always covers the frame. `aspectRatio` sets the frame and `withGrid` shows a rule-of-thirds grid while the image moves.

```tsx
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
```

### Controls

`withControls` adds a toolbar to rotate in 90° steps, flip, zoom with a slider and reset. Pass `labels` to translate it.

```tsx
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
```

### Circle

`shape="circle"` dims everything outside a circular frame, for avatars. The crop is the circle's bounding square.

```tsx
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
```

### Controlled zoom and rotation

`zoom`, `rotation` and `flip` can be controlled. Rotation accepts any angle: the image is scaled so the frame stays covered.

```tsx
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
```

### Reading and exporting the crop

`onCropChange` and the ref's `getCrop()` report the crop in source-image pixels. `toFile()` writes it (a data URL on web, `expo-image-manipulator` on iOS and Android); `toDataURL()` and `toBlob()` are web only.

```tsx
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
```
