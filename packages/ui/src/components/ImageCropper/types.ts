import type { ImageSourcePropType, ViewStyle } from 'react-native';

import type { RadiusInput } from '../../core/theme/tokens';
import type { BaseProps } from '../../core/types/base';
import type { CropFlip, CropRect, CropSize } from './geometry';

export type { CropFlip, CropRect, CropSize };

export type ImageCropperShape = 'rect' | 'circle';

/** Text of the built-in controls and the crop area, for translation. */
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

export interface ImageCropperExportOptions {
  /** Output MIME type. @default 'image/png' */
  type?: 'image/png' | 'image/jpeg' | 'image/webp';
  /** Compression quality for JPEG and WebP, 0 to 1. @default 0.92 */
  quality?: number;
  /** Output width in px; the height follows the crop's aspect ratio. Defaults to the crop's size in source pixels. */
  width?: number;
  /**
   * Clip the output to an ellipse (a circle for a square crop), leaving the
   * corners transparent (PNG / WebP) — for `shape="circle"`. Web only.
   * @default false
   */
  clipToShape?: boolean;
}

export interface ImageCropperFile {
  /** Where the cropped image is: a file uri on iOS / Android, a data URL on web. */
  uri: string;
  /** Width of the cropped image, px. */
  width: number;
  /** Height of the cropped image, px. */
  height: number;
}

/** The imperative handle of `ImageCropper` (its `ref`). */
export interface ImageCropperRef {
  /**
   * The current crop in source-image pixels, as a recipe: flip, rotate
   * clockwise by `rotation`, then cut `x, y, width, height` out of the rotated
   * image (see `CropRect`). Pass it to a server, or to `expo-image-manipulator`
   * as `[{ flip }, { rotate: rotation }, { crop: { originX: x, originY: y, width, height } }]`.
   */
  getCrop: () => CropRect;
  /** Back to the initial zoom, rotation, flip and position. */
  reset: () => void;
  /**
   * Web: the cropped image as a data URL, drawn on an offscreen canvas (a
   * cross-origin image needs `crossOrigin` and CORS headers). iOS / Android:
   * rejects — use `toFile()` or pass `getCrop()` to `expo-image-manipulator`.
   */
  toDataURL: (options?: ImageCropperExportOptions) => Promise<string>;
  /** Web: the cropped image as a `Blob`. iOS / Android: rejects, as `toDataURL`. */
  toBlob: (options?: ImageCropperExportOptions) => Promise<Blob>;
  /**
   * The cropped image as a file: on iOS / Android written by the optional
   * `expo-image-manipulator` package (rejects with an Error naming it when it
   * is not installed); on web a data URL.
   */
  toFile: (options?: ImageCropperExportOptions) => Promise<ImageCropperFile>;
}

export interface ImageCropperProps extends BaseProps<ViewStyle> {
  /** The image: a uri string or a React Native image source (`require(...)`, `{ uri }`). */
  src: string | ImageSourcePropType;
  /**
   * The image's natural size in px, when already known (an image picker
   * reports it). Skips measuring the image.
   */
  imageSize?: CropSize;
  /** Width / height of the crop frame. `shape="circle"` always uses 1. @default 1 */
  aspectRatio?: number;
  /** Shape of the crop frame. A circle dims the corners; the crop itself is its bounding square. @default 'rect' */
  shape?: ImageCropperShape;
  /** Zoom (controlled), where 1 is the smallest scale at which the image covers the frame. */
  zoom?: number;
  /** Initial zoom (uncontrolled). @default 1 */
  defaultZoom?: number;
  /** Called when the zoom changes (gesture, wheel, keyboard, slider). */
  onZoomChange?: (zoom: number) => void;
  /** Smallest zoom. @default 1 */
  minZoom?: number;
  /** Largest zoom. @default 4 */
  maxZoom?: number;
  /** Rotation in degrees, clockwise (controlled). Any angle; the image is always scaled to keep the frame covered. */
  rotation?: number;
  /** Initial rotation (uncontrolled). @default 0 */
  defaultRotation?: number;
  /** Called when the rotation changes. */
  onRotationChange?: (rotation: number) => void;
  /** Mirroring (controlled). */
  flip?: CropFlip;
  /** Initial mirroring (uncontrolled). @default {} */
  defaultFlip?: CropFlip;
  /** Called when the mirroring changes. */
  onFlipChange?: (flip: CropFlip) => void;
  /**
   * Show a toolbar under the image: rotate left / right, flip, a zoom slider
   * and reset.
   * @default false
   */
  withControls?: boolean;
  /** Show a rule-of-thirds grid while the image is being moved or zoomed. @default false */
  withGrid?: boolean;
  /** Text of the controls and the crop area. Merged over the English defaults. */
  labels?: Partial<ImageCropperLabels>;
  /**
   * Called with the crop (see `ref.getCrop()`) once the image is measured and
   * whenever a change settles: at the end of a drag or pinch, and after each
   * wheel, keyboard or toolbar step.
   */
  onCropChange?: (crop: CropRect) => void;
  /**
   * CORS mode for loading the image; needed on web to export a cross-origin
   * image (the server must send CORS headers, and `Vary: Origin` if it also
   * serves the image without them, since the on-screen copy is fetched
   * without CORS and a cached copy of that response cannot be exported).
   */
  crossOrigin?: 'anonymous' | 'use-credentials';
  /** Corner radius of the crop area (a theme token or px). */
  radius?: RadiusInput;
  /** Ignore gestures, keys and the toolbar. @default false */
  disabled?: boolean;
  /** Called when the image cannot be measured or loaded. */
  onError?: (error: Error) => void;
}
