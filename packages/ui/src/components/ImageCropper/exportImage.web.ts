import type { CropRect, CropSize } from './geometry';
import { rotatedBounds } from './geometry';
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

function loadImage(uri: string, crossOrigin: ExportRequest['crossOrigin']): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const element = new window.Image();
    if (crossOrigin) element.crossOrigin = crossOrigin;
    element.onload = () => resolve(element);
    element.onerror = () => reject(new Error(`ImageCropper: could not load "${uri}" for export.`));
    element.src = uri;
  });
}

/** Draws the crop on an offscreen canvas: flip, rotate, then cut — the order `CropRect` describes. */
async function render(request: ExportRequest): Promise<HTMLCanvasElement> {
  const { uri, image, crop, crossOrigin, options = {} } = request;
  if (typeof document === 'undefined') throw new Error('ImageCropper: exporting needs a browser document.');
  if (!uri) throw new Error('ImageCropper: the image source has no uri to export from.');
  if (!(crop.width > 0) || !(crop.height > 0)) throw new Error('ImageCropper: the image has not been measured yet.');

  const element = await loadImage(uri, crossOrigin);
  const natural = image ?? { width: element.naturalWidth, height: element.naturalHeight };
  const output = options.width && options.width > 0 ? options.width / crop.width : 1;
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(crop.width * output));
  canvas.height = Math.max(1, Math.round(crop.height * output));
  const context = canvas.getContext('2d');
  if (!context) throw new Error('ImageCropper: this browser has no 2D canvas.');

  if (options.clipToShape) {
    context.beginPath();
    context.ellipse(canvas.width / 2, canvas.height / 2, canvas.width / 2, canvas.height / 2, 0, 0, Math.PI * 2);
    context.clip();
  } else if ((options.type ?? 'image/png') === 'image/jpeg') {
    // JPEG has no alpha: give a transparent source a white ground rather than black.
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, canvas.width, canvas.height);
  }

  const bounds = rotatedBounds(natural, crop.rotation);
  context.scale(output, output);
  context.translate(bounds.width / 2 - crop.x, bounds.height / 2 - crop.y);
  context.rotate((crop.rotation * Math.PI) / 180);
  context.scale(crop.flipHorizontal ? -1 : 1, crop.flipVertical ? -1 : 1);
  context.drawImage(element, -natural.width / 2, -natural.height / 2, natural.width, natural.height);
  return canvas;
}

export async function exportDataURL(request: ExportRequest): Promise<string> {
  const canvas = await render(request);
  // Throws a SecurityError for a cross-origin image loaded without CORS.
  return canvas.toDataURL(request.options?.type ?? 'image/png', request.options?.quality ?? 0.92);
}

export async function exportBlob(request: ExportRequest): Promise<Blob> {
  const canvas = await render(request);
  return new Promise<Blob>((resolve, reject) => {
    try {
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error('ImageCropper: the browser could not encode the image.'))),
        request.options?.type ?? 'image/png',
        request.options?.quality ?? 0.92
      );
    } catch (error) {
      reject(error);
    }
  });
}

export async function exportFile(request: ExportRequest): Promise<ImageCropperFile> {
  const canvas = await render(request);
  return {
    uri: canvas.toDataURL(request.options?.type ?? 'image/png', request.options?.quality ?? 0.92),
    width: canvas.width,
    height: canvas.height,
  };
}
