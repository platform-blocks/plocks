import { act, fireEvent, screen } from '@testing-library/react';

import { sharedDirection } from '../shared/direction';
import { sliderPoint } from '../shared/slider';
import type { DragOptions, DragPoint, DragSliderOptions } from '../shared/slider';
import { getA11yState } from './a11y';
import type { TextMatch } from './overlays';
import { settle } from './timers';

/** An element, or the accessible name to find it by. */
export type ElementOrName = Element | TextMatch;

const isElement = (target: ElementOrName): target is Element => target instanceof Element;

function byRole(roles: string[], name: TextMatch, what: string): HTMLElement {
  const found = roles.flatMap((role) => screen.queryAllByRole(role, { name }));
  if (found.length === 0) throw new Error(`Unable to find ${what} named ${String(name)}.`);
  // The last match is the one in the topmost layer.
  return found[found.length - 1];
}

function focus(element: Element): void {
  act(() => {
    (element as HTMLElement).focus?.();
  });
}

// --- Select ------------------------------------------------------------------

/**
 * Opens a `Select` (or any picker with the same trigger: `MultiSelect`,
 * `Cascader`) and waits for its listbox. Pass the combobox element or its label.
 *
 * ```tsx
 * await openSelect('Sport');
 * expect(screen.getAllByRole('option')).toHaveLength(4);
 * ```
 */
export async function openSelect(select: ElementOrName): Promise<HTMLElement> {
  const trigger = (isElement(select) ? select : byRole(['combobox', 'button'], select, 'a select')) as HTMLElement;
  if (!getA11yState(trigger).expanded) {
    focus(trigger);
    fireEvent.click(trigger);
  }
  await settle();
  return trigger;
}

/**
 * Clicks an option of the open Select or AutoComplete, by its text.
 *
 * ```tsx
 * await openSelect('Sport');
 * await chooseOption('Tennis');
 * ```
 */
export async function chooseOption(option: TextMatch): Promise<void> {
  fireEvent.click(byRole(['option'], option, 'an option'));
  await settle();
}

/**
 * Opens a Select and chooses an option: the two steps above in one.
 *
 * ```tsx
 * await selectOption('Sport', 'Tennis');
 * expect(onChange).toHaveBeenCalledWith('tennis', expect.anything());
 * ```
 */
export async function selectOption(select: ElementOrName, option: TextMatch): Promise<void> {
  await openSelect(select);
  await chooseOption(option);
}

// --- AutoComplete ------------------------------------------------------------

/**
 * Types into an `AutoComplete` and waits for its suggestions; with `option`,
 * also chooses one. Pass the input element or its label.
 *
 * ```tsx
 * await fillAutoComplete('City', 'Pa', 'Paris');
 * expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ value: 'paris' }));
 * ```
 */
export async function fillAutoComplete(input: ElementOrName, text: string, option?: TextMatch): Promise<void> {
  const field = isElement(input) ? input : byRole(['combobox', 'searchbox', 'textbox'], input, 'an autocomplete input');
  focus(field);
  fireEvent.change(field, { target: { value: text } });
  await settle();
  if (option !== undefined) await chooseOption(option);
}

// --- Menu --------------------------------------------------------------------

/**
 * Opens a `Menu` from its trigger (element or accessible name) and waits for
 * the dropdown; focus moves to the first item, as it does for a user.
 *
 * ```tsx
 * await openMenu('Actions');
 * expect(getMenu()).toBeTruthy();
 * ```
 */
export async function openMenu(trigger: ElementOrName): Promise<HTMLElement> {
  const element = (isElement(trigger) ? trigger : byRole(['button'], trigger, 'a menu trigger')) as HTMLElement;
  if (!getA11yState(element).expanded) {
    focus(element);
    fireEvent.click(element);
  }
  await settle();
  return element;
}

/**
 * Clicks an item of the open menu, by its text.
 *
 * ```tsx
 * await openMenu('Actions');
 * await chooseMenuItem('Rename');
 * ```
 */
export async function chooseMenuItem(item: TextMatch): Promise<void> {
  fireEvent.click(byRole(['menuitem', 'menuitemcheckbox', 'menuitemradio'], item, 'a menu item'));
  await settle();
}

/**
 * Opens a menu and clicks an item: the two steps above in one.
 *
 * ```tsx
 * await selectMenuItem('Actions', 'Rename');
 * expect(onRename).toHaveBeenCalledTimes(1);
 * ```
 */
export async function selectMenuItem(trigger: ElementOrName, item: TextMatch): Promise<void> {
  await openMenu(trigger);
  await chooseMenuItem(item);
}

// --- Drag --------------------------------------------------------------------

/**
 * Drags across an element with the mouse: button down at `from`, move to `to`
 * in `steps` moves, button up. react-native-web turns these into the responder
 * events the library's drag gesture runs on, so it works on a Slider,
 * RangeSlider, Knob, Rating, ColorPicker, Joystick, ….
 *
 * Points are relative to the top-left corner of the element's box (the
 * default 320×40 one unless a test gave it another).
 *
 * ```tsx
 * await drag(screen.getByTestId('knob'), { x: 20, y: 20 }, { x: 180, y: 20 });
 * ```
 */
export async function drag(element: Element, from: DragPoint, to: DragPoint, { steps = 4 }: DragOptions = {}): Promise<void> {
  const rect = element.getBoundingClientRect();
  const at = (point: DragPoint) => ({ clientX: rect.left + point.x, clientY: rect.top + point.y });
  const count = Math.max(1, Math.floor(steps));

  fireEvent.mouseDown(element, { ...at(from), button: 0, buttons: 1 });
  for (let index = 1; index <= count; index += 1) {
    const point = {
      x: from.x + ((to.x - from.x) * index) / count,
      y: from.y + ((to.y - from.y) * index) / count,
    };
    fireEvent.mouseMove(element, { ...at(point), buttons: 1 });
  }
  fireEvent.mouseUp(element, { ...at(to), button: 0 });
  await settle(0);
}

/**
 * Drags a `Slider` thumb to a value. Pass the element with the `slider` role
 * (`screen.getByRole('slider')`); for a `RangeSlider`, the thumb to move. The
 * drag starts on the thumb and ends where the track maps to `value`, so
 * `onChange` and `onChangeEnd` fire as they do for a pointer.
 *
 * ```tsx
 * await dragSlider(screen.getByRole('slider', { name: 'Volume' }), 60);
 * expect(onChange).toHaveBeenLastCalledWith(60);
 * ```
 */
export async function dragSlider(slider: Element, value: number, options: DragSliderOptions = {}): Promise<void> {
  const surface = slider.parentElement;
  if (!surface) throw new Error('dragSlider(): the slider thumb has no track around it.');
  const rect = surface.getBoundingClientRect();
  // A RangeSlider bounds each thumb by its sibling, so the track's own range
  // is the widest one its thumbs report.
  const thumbs = [slider, ...Array.from(surface.querySelectorAll('[role="slider"]'))];
  const bound = (key: 'min' | 'max', fallback: number) => {
    const values = thumbs
      .map((thumb) => thumb.getAttribute(`aria-value${key}`))
      .filter((raw): raw is string => raw !== null)
      .map(Number)
      .filter((candidate) => Number.isFinite(candidate));
    return values.length ? Math[key](...values) : fallback;
  };
  const geometry = {
    rect: { x: rect.left, y: rect.top, width: rect.width, height: rect.height },
    min: options.min ?? bound('min', 0),
    max: options.max ?? bound('max', 100),
    vertical: options.vertical ?? slider.getAttribute('aria-orientation') === 'vertical',
    inverted: options.inverted ?? false,
    rtl: (options.direction ?? sharedDirection.get()) === 'rtl',
    thumbSize: options.thumbSize ?? (parseFloat((slider as HTMLElement).style?.width ?? '') || 0),
  };
  const current = Number(slider.getAttribute('aria-valuenow') ?? geometry.min);
  await drag(surface, sliderPoint(geometry, current), sliderPoint(geometry, value), options);
}
