import type { TestRect } from './types';

/** A point relative to the top-left corner of the surface being dragged. */
export interface DragPoint {
  x: number;
  y: number;
}

/** Options of `drag`. */
export interface DragOptions {
  /** How many move events the drag is split into. Default 4. */
  steps?: number;
}

/** Options of `dragSlider`. Everything is read from the slider when it can be. */
export interface DragSliderOptions extends DragOptions {
  /** The slider was rendered with `inverted`. Default `false`; it cannot be read from the element. */
  inverted?: boolean;
  /** Default: the slider's `aria-orientation`. */
  vertical?: boolean;
  /** Default: the `direction` of the last `renderWithPlocks`. */
  direction?: 'ltr' | 'rtl';
  /** Default: the thumb's own width. */
  thumbSize?: number;
  /** The slider's `min`. Default: read from the thumb(s). */
  min?: number;
  /** The slider's `max`. Default: read from the thumb(s). */
  max?: number;
}

export interface SliderGeometry {
  rect: TestRect;
  min: number;
  max: number;
  vertical: boolean;
  inverted: boolean;
  rtl: boolean;
  thumbSize: number;
}

/**
 * Where on its track a slider shows `value` — the inverse of the Slider's own
 * point-to-value mapping: the thumb's centre travels from half a thumb inside
 * one end to half a thumb inside the other; a vertical track has its maximum
 * at the top, `inverted` flips either axis, and RTL mirrors a horizontal one.
 */
export function sliderPoint({ rect, min, max, vertical, inverted, rtl, thumbSize }: SliderGeometry, value: number): DragPoint {
  const span = max - min;
  const ratio = span === 0 ? 0 : Math.min(1, Math.max(0, (value - min) / span));
  const reversed = vertical !== inverted;
  const size = vertical ? rect.height : rect.width;
  const length = Math.max(1, size - thumbSize);
  const along = thumbSize / 2 + (reversed ? 1 - ratio : ratio) * length;
  if (vertical) return { x: rect.width / 2, y: along };
  return { x: rtl ? rect.width - along : along, y: rect.height / 2 };
}
