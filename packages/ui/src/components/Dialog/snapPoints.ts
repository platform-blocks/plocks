/**
 * A bottom-sheet snap point: how tall the sheet rests.
 * - a number from 0 to 1 — that fraction of the available height (`0.5`)
 * - a number above 1 — pixels (`320`)
 * - a string — `'50%'`, `'320px'`, or `'content'` for the sheet's own content height
 */
export type DialogSnapPoint = number | string;

/** Flick distance: release velocity (px/ms) is projected this many ms ahead. */
const VELOCITY_PROJECTION_MS = 180;

/** One snap point as a sheet height in px, within `[0, available]`. */
export function resolveSnapPoint(point: DialogSnapPoint, available: number, contentHeight?: number): number {
  let height: number;
  if (typeof point === 'number') {
    height = point <= 1 ? point * available : point;
  } else if (point === 'content') {
    height = contentHeight ?? available;
  } else if (point.trim().endsWith('%')) {
    height = (parseFloat(point) / 100) * available;
  } else {
    height = parseFloat(point);
  }
  if (!Number.isFinite(height)) height = available;
  return Math.max(0, Math.min(available, Math.round(height)));
}

/** Every snap point as a sheet height in px, in the order given. */
export function resolveSnapHeights(
  points: ReadonlyArray<DialogSnapPoint> | undefined,
  available: number,
  contentHeight?: number
): number[] {
  if (!points || points.length === 0) return [];
  return points.map((point) => resolveSnapPoint(point, available, contentHeight));
}

/** Indices of `heights`, shortest sheet first. */
export function sortSnapIndices(heights: ReadonlyArray<number>): number[] {
  return heights.map((_, index) => index).sort((a, b) => heights[a] - heights[b]);
}

/**
 * Where a released sheet settles: the index of the snap point nearest to where
 * the drag was heading (`velocityY` in px/ms, positive downward), or
 * `'dismiss'` when it was let go, or flicked, well below the lowest one.
 */
export function pickSnapTarget(
  heights: ReadonlyArray<number>,
  currentHeight: number,
  velocityY: number,
  dismissible: boolean
): number | 'dismiss' {
  const projected = currentHeight - velocityY * VELOCITY_PROJECTION_MS;
  const lowest = Math.min(...heights);
  if (dismissible && currentHeight < lowest && projected < lowest * 0.6) return 'dismiss';

  let nearest = 0;
  for (let i = 1; i < heights.length; i += 1) {
    if (Math.abs(heights[i] - projected) < Math.abs(heights[nearest] - projected)) nearest = i;
  }
  return nearest;
}
