import { resolveOptionalModule } from '../../utils/optionalModule';
import type { CropRect, CropSize } from './geometry';
import type { ImageCropperExportOptions, ImageCropperFile } from './types';

export interface ExportRequest {
  /** The image's uri. */
  uri: string | null;
  /** Natural size of the image. */
  image: CropSize | null;
  crop: CropRect;
  crossOrigin?: 'anonymous' | 'use-credentials';
  options?: ImageCropperExportOptions;
}

type ManipulatorAction =
  | { flip: 'horizontal' | 'vertical' }
  | { rotate: number }
  | { crop: { originX: number; originY: number; width: number; height: number } }
  | { resize: { width: number } };

interface ManipulatorResult {
  uri: string;
  width: number;
  height: number;
}

interface ManipulatorContext {
  flip: (direction: 'horizontal' | 'vertical') => ManipulatorContext;
  rotate: (degrees: number) => ManipulatorContext;
  crop: (rect: { originX: number; originY: number; width: number; height: number }) => ManipulatorContext;
  resize: (size: { width: number }) => ManipulatorContext;
  renderAsync: () => Promise<{ saveAsync: (options?: { format?: string; compress?: number }) => Promise<ManipulatorResult> }>;
}

/** The parts of `expo-image-manipulator` (an optional dependency) used here: the function API, or the newer context API. */
interface ExpoImageManipulatorModule {
  manipulateAsync?: (
    uri: string,
    actions: ManipulatorAction[],
    options?: { format?: string; compress?: number }
  ) => Promise<ManipulatorResult>;
  ImageManipulator?: { manipulate?: (uri: string) => ManipulatorContext };
}

const NO_CANVAS_MESSAGE =
  'ImageCropper: toDataURL() and toBlob() draw on a canvas and only work on web. On iOS and Android call toFile() (needs the optional `expo-image-manipulator` package), or pass getCrop() to `expo-image-manipulator` yourself: [{ flip }, { rotate: crop.rotation }, { crop: { originX: crop.x, originY: crop.y, width: crop.width, height: crop.height } }].';

const MISSING_MODULE_MESSAGE =
  'ImageCropper: toFile() on iOS and Android needs the optional package `expo-image-manipulator`. Install it with `npx expo install expo-image-manipulator`, or crop with your own pipeline from getCrop().';

// The require sits lexically inside its own try/catch so Metro treats the
// package as optional (see utils/optionalModule). This file is the native
// implementation only: `exportImage.web.ts` replaces it in web bundles, which
// therefore never reference the package.
const loadManipulator = () =>
  resolveOptionalModule<ExpoImageManipulatorModule>('expo-image-manipulator', {
    loader: () => { try { return require('expo-image-manipulator'); } catch { return null; } },
  });

const FORMATS = { 'image/png': 'png', 'image/jpeg': 'jpeg', 'image/webp': 'webp' } as const;

/** The crop as `expo-image-manipulator` actions: flip, rotate, cut, then an optional resize. */
export function toManipulatorActions(crop: CropRect, options: ImageCropperExportOptions = {}): ManipulatorAction[] {
  const actions: ManipulatorAction[] = [];
  if (crop.flipHorizontal) actions.push({ flip: 'horizontal' });
  if (crop.flipVertical) actions.push({ flip: 'vertical' });
  if (crop.rotation !== 0) actions.push({ rotate: crop.rotation });
  actions.push({ crop: { originX: crop.x, originY: crop.y, width: crop.width, height: crop.height } });
  if (options.width && options.width > 0 && Math.round(options.width) !== crop.width) {
    actions.push({ resize: { width: Math.round(options.width) } });
  }
  return actions;
}

export function exportDataURL(_request: ExportRequest): Promise<string> {
  return Promise.reject(new Error(NO_CANVAS_MESSAGE));
}

export function exportBlob(_request: ExportRequest): Promise<Blob> {
  return Promise.reject(new Error(NO_CANVAS_MESSAGE));
}

export async function exportFile(request: ExportRequest): Promise<ImageCropperFile> {
  const { uri, crop, options = {} } = request;
  const manipulator = loadManipulator();
  if (!manipulator) throw new Error(MISSING_MODULE_MESSAGE);
  if (!uri) throw new Error('ImageCropper: the image source has no uri to export from.');
  if (!(crop.width > 0) || !(crop.height > 0)) throw new Error('ImageCropper: the image has not been measured yet.');

  const actions = toManipulatorActions(crop, options);
  const save = { format: FORMATS[options.type ?? 'image/png'], compress: options.quality ?? 0.92 };

  let result: ManipulatorResult;
  if (typeof manipulator.manipulateAsync === 'function') {
    result = await manipulator.manipulateAsync(uri, actions, save);
  } else if (typeof manipulator.ImageManipulator?.manipulate === 'function') {
    let context = manipulator.ImageManipulator.manipulate(uri);
    for (const action of actions) {
      if ('flip' in action) context = context.flip(action.flip);
      else if ('rotate' in action) context = context.rotate(action.rotate);
      else if ('crop' in action) context = context.crop(action.crop);
      else context = context.resize(action.resize);
    }
    result = await (await context.renderAsync()).saveAsync(save);
  } else {
    throw new Error(MISSING_MODULE_MESSAGE);
  }
  return { uri: result.uri, width: result.width, height: result.height };
}
