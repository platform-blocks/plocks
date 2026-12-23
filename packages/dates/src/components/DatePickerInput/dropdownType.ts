import { useOverlayMode, useViewport } from '@plocks/ui';
import type { ResponsiveProp } from '@plocks/ui';

/** How a picker input presents its panel. */
export type PickerDropdownKind = 'popover' | 'sheet' | 'modal';

/**
 * A presentation, or one per breakpoint: `{ base: 'sheet', md: 'popover' }`
 * is a bottom sheet on phones and an anchored dropdown from `md` up.
 */
export type PickerDropdownType = ResponsiveProp<PickerDropdownKind>;

/** Props shared by every picker input that opens a panel. */
export interface PickerDropdownProps {
  /**
   * How the panel is presented:
   * - `'modal'` — a centered dialog card;
   * - `'sheet'` — a bottom sheet (full width, slides up);
   * - `'popover'` — a dropdown anchored to the field on desktop web (the
   *   centered card on native and on phone / tablet browsers).
   *
   * Accepts a responsive object keyed by breakpoint, e.g.
   * `{ base: 'sheet', md: 'popover' }`.
   */
  dropdownType?: PickerDropdownType;
  /**
   * Treat the selection as a draft while the panel is a sheet or modal: the
   * value only changes when the user presses the apply button, and dismissing
   * the panel (cancel, close button, backdrop, Escape / back) discards the
   * draft. Has no effect on a popover.
   * @default false
   */
  applyOnSubmit?: boolean;
  /** Label of the button that applies the draft (`applyOnSubmit`). @default 'Apply' */
  applyLabel?: string;
  /** Label of the button that discards the draft (`applyOnSubmit`). @default 'Cancel' */
  cancelLabel?: string;
}

/** Ascending breakpoint names, as `useViewport().breakpoint` reports them. */
const ORDER = ['base', 'xs', 'sm', 'md', 'lg', 'xl'] as const;

/**
 * The presentation `value` asks for at `breakpoint`: the entry of the largest
 * breakpoint at or below it, else `base`, else `fallback`.
 */
export function resolveDropdownKind(
  value: PickerDropdownType | undefined,
  breakpoint: string,
  fallback: PickerDropdownKind = 'modal'
): PickerDropdownKind {
  if (value == null) return fallback;
  if (typeof value !== 'object') return value;
  const map = value as Partial<Record<string, PickerDropdownKind>>;
  const current = Math.max(0, ORDER.indexOf(breakpoint as (typeof ORDER)[number]));
  for (let i = current; i >= 0; i -= 1) {
    const match = map[ORDER[i]];
    if (match !== undefined) return match;
  }
  return fallback;
}

/**
 * The presentation in effect right now. A `'popover'` needs a pointer-sized
 * screen to anchor to, so on native and on phone / tablet browsers it becomes
 * the centered `'modal'` card (what `dropdownType="popover"` always did).
 */
export function useDropdownKind(
  value: PickerDropdownType | undefined,
  fallback: PickerDropdownKind = 'modal'
): PickerDropdownKind {
  const { breakpoint } = useViewport();
  const { shouldUseModal } = useOverlayMode();
  const kind = resolveDropdownKind(value, breakpoint, fallback);
  return kind === 'popover' && shouldUseModal ? 'modal' : kind;
}
