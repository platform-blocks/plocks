/**
 * Pure geometry for ImageCropper. No React, no platform APIs.
 *
 * Conventions:
 * - `image` is the source image's natural size in pixels.
 * - `frame` is the crop frame's size on screen.
 * - `offset` is where the image's centre sits relative to the frame's centre,
 *   in screen px.
 * - `rotation` is in degrees, clockwise (as CSS `rotate()` and
 *   `expo-image-manipulator`'s `rotate` action).
 * - The image is drawn flipped first, then rotated, then scaled by
 *   `coverScale × zoom`, then moved by `offset`.
 */

export interface CropSize {
  width: number;
  height: number;
}

export interface CropPoint {
  x: number;
  y: number;
}

export interface CropFlip {
  /** Mirrored left-to-right. */
  horizontal?: boolean;
  /** Mirrored top-to-bottom. */
  vertical?: boolean;
}

export interface CropState {
  image: CropSize;
  frame: CropSize;
  offset: CropPoint;
  zoom: number;
  rotation: number;
}

/**
 * The cropped region, in source-image pixels, as a recipe: flip the source
 * (`flipHorizontal` / `flipVertical`), rotate it clockwise by `rotation`
 * degrees (the canvas grows to the rotated image's bounding box, which for
 * 90° steps just swaps width and height), then cut the rectangle
 * `x, y, width, height` out of that. With no rotation and no flip the
 * rectangle is in plain source coordinates.
 */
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

const ORIGIN: CropPoint = { x: 0, y: 0 };
const positive = (value: number) => Number.isFinite(value) && value > 0;
const zero = (value: number) => value || 0; // -0 → 0

/** Degrees in [0, 360). Non-finite input counts as 0. */
export function normalizeRotation(rotation: number): number {
  if (!Number.isFinite(rotation)) return 0;
  return zero(((rotation % 360) + 360) % 360);
}

/** cos and sin of a rotation, exact (0, ±1) at multiples of 90°. */
export function rotationVector(rotation: number): { cos: number; sin: number } {
  const degrees = normalizeRotation(rotation);
  if (degrees % 90 === 0) {
    const quarter = degrees / 90;
    return { cos: [1, 0, -1, 0][quarter], sin: [0, 1, 0, -1][quarter] };
  }
  const radians = (degrees * Math.PI) / 180;
  return { cos: Math.cos(radians), sin: Math.sin(radians) };
}

/** Rotates a vector clockwise (screen coordinates, y down) by `rotation` degrees. */
export function rotatePoint(point: CropPoint, rotation: number): CropPoint {
  const { cos, sin } = rotationVector(rotation);
  return { x: zero(point.x * cos - point.y * sin), y: zero(point.x * sin + point.y * cos) };
}

/** The axis-aligned bounding box of a `size` rectangle rotated by `rotation`. */
export function rotatedBounds(size: CropSize, rotation: number): CropSize {
  const { cos, sin } = rotationVector(rotation);
  const c = Math.abs(cos);
  const s = Math.abs(sin);
  return { width: size.width * c + size.height * s, height: size.width * s + size.height * c };
}

export function clampZoom(zoom: number, minZoom: number, maxZoom: number): number {
  const min = positive(minZoom) ? minZoom : 1;
  const max = positive(maxZoom) ? Math.max(min, maxZoom) : min;
  if (!Number.isFinite(zoom)) return min;
  return Math.min(max, Math.max(min, zoom));
}

/**
 * The scale at which the rotated image just covers the frame when centred —
 * the scale that `zoom = 1` stands for.
 *
 * The frame is covered when, seen from the image's own axes, the frame (a
 * rectangle turned by `-rotation`) fits inside the image; a convex shape fits
 * an axis-aligned rectangle exactly when its bounding box does, so this is
 * exact for every angle, not only 90° steps.
 */
export function coverScale(image: CropSize, frame: CropSize, rotation: number): number {
  if (!positive(image.width) || !positive(image.height) || !positive(frame.width) || !positive(frame.height)) return 1;
  const needed = rotatedBounds(frame, rotation);
  return Math.max(needed.width / image.width, needed.height / image.height);
}

/** Screen px per source px for a state: `coverScale × zoom`. */
export function totalScale(state: Pick<CropState, 'image' | 'frame' | 'zoom' | 'rotation'>): number {
  const zoom = positive(state.zoom) ? state.zoom : 1;
  return coverScale(state.image, state.frame, state.rotation) * zoom;
}

/**
 * Clamps `offset` so the frame never shows anything but image.
 *
 * Worked out in the image's own axes: the frame's centre may move within the
 * image by half of (image size − the frame's bounding box in those axes) on
 * each axis. As with {@link coverScale} this is exact for any rotation.
 */
export function clampOffset(state: CropState): CropPoint {
  const { image, frame, offset, rotation } = state;
  if (!positive(image.width) || !positive(image.height) || !positive(frame.width) || !positive(frame.height)) return ORIGIN;
  const scale = totalScale(state);
  const needed = rotatedBounds(frame, rotation);
  const maxX = Math.max(0, (image.width * scale - needed.width) / 2);
  const maxY = Math.max(0, (image.height * scale - needed.height) / 2);
  const x = Number.isFinite(offset.x) ? offset.x : 0;
  const y = Number.isFinite(offset.y) ? offset.y : 0;
  // Frame centre relative to the image centre, in the image's axes.
  const local = rotatePoint({ x: -x, y: -y }, -rotation);
  const clamped = {
    x: Math.min(maxX, Math.max(-maxX, local.x)),
    y: Math.min(maxY, Math.max(-maxY, local.y)),
  };
  const back = rotatePoint(clamped, rotation);
  return { x: zero(-back.x), y: zero(-back.y) };
}

/** The offset after zooming from `zoom` to `nextZoom` so the image point under `focal` (relative to the frame centre) stays put. Not clamped. */
export function zoomAround(offset: CropPoint, zoom: number, nextZoom: number, focal: CropPoint = ORIGIN): CropPoint {
  if (!positive(zoom) || !positive(nextZoom)) return offset;
  const ratio = nextZoom / zoom;
  return { x: zero(focal.x - ratio * (focal.x - offset.x)), y: zero(focal.y - ratio * (focal.y - offset.y)) };
}

/**
 * The offset after turning the image from `from` to `to` degrees about the
 * frame's centre, so the content under the centre stays there. The cover scale
 * changes with the angle, so the offset is rescaled as well. Not clamped.
 */
export function rotateOffset(offset: CropPoint, from: number, to: number, image: CropSize, frame: CropSize): CropPoint {
  const before = coverScale(image, frame, from);
  const after = coverScale(image, frame, to);
  const turned = rotatePoint(offset, to - from);
  const ratio = before > 0 ? after / before : 1;
  return { x: zero(turned.x * ratio), y: zero(turned.y * ratio) };
}

/** The offset after mirroring the image on `axis` (in its own axes), so the content under the frame centre stays there. */
export function flipOffset(offset: CropPoint, rotation: number, axis: 'horizontal' | 'vertical'): CropPoint {
  const local = rotatePoint(offset, -rotation);
  const mirrored = axis === 'horizontal' ? { x: -local.x, y: local.y } : { x: local.x, y: -local.y };
  return rotatePoint(mirrored, rotation);
}

/** An offset together with the transform it was set under. */
export interface CropAnchor extends CropPoint {
  zoom: number;
  rotation: number;
  flipHorizontal: boolean;
  flipVertical: boolean;
}

/**
 * Carries an offset over to a different zoom, rotation or flip so the source
 * pixel under the frame's centre stays there: the offset is taken into the
 * image's own axes, mirrored on the axes whose flip changed, turned to the new
 * rotation and rescaled. Not clamped.
 */
export function rebaseOffset(
  anchor: CropAnchor,
  next: { zoom: number; rotation: number; flip?: CropFlip },
  image: CropSize,
  frame: CropSize
): CropPoint {
  const before = coverScale(image, frame, anchor.rotation) * (positive(anchor.zoom) ? anchor.zoom : 1);
  const after = coverScale(image, frame, next.rotation) * (positive(next.zoom) ? next.zoom : 1);
  const ratio = before > 0 ? after / before : 1;
  const local = rotatePoint({ x: anchor.x, y: anchor.y }, -anchor.rotation);
  const mirrored = {
    x: !!next.flip?.horizontal !== anchor.flipHorizontal ? -local.x : local.x,
    y: !!next.flip?.vertical !== anchor.flipVertical ? -local.y : local.y,
  };
  const turned = rotatePoint(mirrored, next.rotation);
  return { x: zero(turned.x * ratio), y: zero(turned.y * ratio) };
}

/**
 * The region of the source the frame shows, as a {@link CropRect}. The offset
 * is clamped first, and the rectangle is rounded to whole pixels and kept
 * inside the rotated image's bounds.
 */
export function getCropRect(state: CropState, flip: CropFlip = {}): CropRect {
  const rotation = normalizeRotation(state.rotation);
  const base = { rotation, flipHorizontal: !!flip.horizontal, flipVertical: !!flip.vertical };
  const { image, frame } = state;
  if (!positive(image.width) || !positive(image.height) || !positive(frame.width) || !positive(frame.height)) {
    return { x: 0, y: 0, width: 0, height: 0, ...base };
  }
  const scale = totalScale(state);
  const offset = clampOffset(state);
  const canvas = rotatedBounds(image, rotation);
  const canvasWidth = Math.round(canvas.width);
  const canvasHeight = Math.round(canvas.height);
  const width = Math.max(1, Math.min(canvasWidth, Math.round(frame.width / scale)));
  const height = Math.max(1, Math.min(canvasHeight, Math.round(frame.height / scale)));
  // The frame's centre in the rotated image's pixel space.
  const centreX = canvas.width / 2 - offset.x / scale;
  const centreY = canvas.height / 2 - offset.y / scale;
  const x = Math.min(canvasWidth - width, Math.max(0, Math.round(centreX - frame.width / scale / 2)));
  const y = Math.min(canvasHeight - height, Math.max(0, Math.round(centreY - frame.height / scale / 2)));
  return { x: zero(x), y: zero(y), width, height, ...base };
}

/** Whether two crop rectangles describe the same crop. */
export function sameCrop(a: CropRect | null, b: CropRect | null): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  return (
    a.x === b.x &&
    a.y === b.y &&
    a.width === b.width &&
    a.height === b.height &&
    a.rotation === b.rotation &&
    a.flipHorizontal === b.flipHorizontal &&
    a.flipVertical === b.flipVertical
  );
}
