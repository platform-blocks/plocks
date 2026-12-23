import { act, fireEvent, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import type { ReactTestInstance } from 'react-test-renderer';

import { sharedDirection } from '../shared/direction';
import { completeRect, sharedState } from '../shared/state';
import { sliderPoint } from '../shared/slider';
import type { DragOptions, DragPoint, DragSliderOptions } from '../shared/slider';
import type { TestRect } from '../shared/types';
import { getA11yState } from './a11y';
import { fireLayout } from './layout';
import { settle } from './timers';
import { findHosts, hostParent, isHost, matchesText, nameOf, roleOf } from './tree';
import type { TextMatch } from './tree';

/** An element, or the accessible name to find it by. */
export type ElementOrName = ReactTestInstance | TextMatch;

const isElement = (target: ElementOrName): target is ReactTestInstance =>
  typeof target === 'object' && !(target instanceof RegExp);

function byRole(roles: string[], name: TextMatch, what: string): ReactTestInstance {
  const found = findHosts((node) => roles.includes(roleOf(node) ?? '') && matchesText(nameOf(node), name));
  if (found.length === 0) throw new Error(`Unable to find ${what} named ${String(name)}.`);
  // The last match is the one in the topmost layer.
  return found[found.length - 1];
}

// --- Select ------------------------------------------------------------------

/**
 * Opens a `Select` (or any picker with the same trigger: `MultiSelect`,
 * `Cascader`) and waits for its options. Pass the trigger element or its
 * label. On native the options open in a sheet.
 *
 * ```tsx
 * await openSelect('Sport');
 * expect(screen.getAllByRole('option')).toHaveLength(4);
 * ```
 */
export async function openSelect(select: ElementOrName): Promise<ReactTestInstance> {
  const trigger = isElement(select) ? select : byRole(['button', 'combobox'], select, 'a select');
  if (!getA11yState(trigger).expanded) fireEvent.press(trigger);
  await settle();
  return trigger;
}

/**
 * Presses an option of the open Select or AutoComplete, by its text.
 *
 * ```tsx
 * await openSelect('Sport');
 * await chooseOption('Tennis');
 * ```
 */
export async function chooseOption(option: TextMatch): Promise<void> {
  fireEvent.press(byRole(['option'], option, 'an option'));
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
  fireEvent.changeText(field, text);
  await settle();
  if (option !== undefined) await chooseOption(option);
}

// --- Menu --------------------------------------------------------------------

/**
 * Opens a `Menu` from its trigger (element or accessible name) and waits for
 * the dropdown.
 *
 * ```tsx
 * await openMenu('Actions');
 * expect(getMenu()).toBeTruthy();
 * ```
 */
export async function openMenu(trigger: ElementOrName): Promise<ReactTestInstance> {
  const element = isElement(trigger) ? trigger : screen.getByRole('button', { name: trigger });
  if (!getA11yState(element).expanded) fireEvent.press(element);
  await settle();
  return element;
}

/**
 * Presses an item of the open menu, by its text.
 *
 * ```tsx
 * await openMenu('Actions');
 * await chooseMenuItem('Rename');
 * ```
 */
export async function chooseMenuItem(item: TextMatch): Promise<void> {
  fireEvent.press(byRole(['menuitem', 'menuitemcheckbox', 'menuitemradio'], item, 'a menu item'));
  await settle();
}

/**
 * Opens a menu and presses an item: the two steps above in one.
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

type ResponderProps = Record<string, ((event: unknown) => unknown) | undefined>;

/** The nearest element (itself or an ancestor) that owns a pan gesture. */
function gestureSurface(element: ReactTestInstance): ReactTestInstance {
  for (let node: ReactTestInstance | null = element; node; node = hostParent(node)) {
    if (typeof node.props.onResponderGrant === 'function' && typeof node.props.onResponderMove === 'function') {
      return node;
    }
  }
  throw new Error('drag(): the element is not inside a draggable surface (no pan responder found).');
}

function rectOfElement(element: ReactTestInstance): TestRect | undefined {
  const { rects } = sharedState();
  for (let node: ReactTestInstance | null = element, depth = 0; node && depth < 4; node = node.parent, depth += 1) {
    const instance = node.instance as object | null;
    const rect = instance ? rects.get(instance) : undefined;
    if (rect) return rect;
  }
  return undefined;
}

let touchClock = 1;

/** A responder event as PanResponder reads it: the native touch, and the touch history. */
function touchEvent(rect: TestRect, start: DragPoint, previous: DragPoint, point: DragPoint, active: boolean) {
  touchClock += 16;
  const page = (p: DragPoint) => ({ x: rect.x + p.x, y: rect.y + p.y });
  const touch = {
    identifier: 0,
    locationX: point.x,
    locationY: point.y,
    pageX: page(point).x,
    pageY: page(point).y,
    timestamp: touchClock,
    target: 0,
  };
  return {
    nativeEvent: { ...touch, touches: active ? [touch] : [], changedTouches: [touch] },
    touchHistory: {
      numberActiveTouches: active ? 1 : 0,
      indexOfSingleActiveTouch: 0,
      mostRecentTimeStamp: touchClock,
      touchBank: [
        {
          touchActive: active,
          startPageX: page(start).x,
          startPageY: page(start).y,
          startTimeStamp: touchClock - 16,
          currentPageX: page(point).x,
          currentPageY: page(point).y,
          currentTimeStamp: touchClock,
          previousPageX: page(previous).x,
          previousPageY: page(previous).y,
          previousTimeStamp: touchClock - 16,
        },
      ],
    },
    persist() {},
    preventDefault() {},
    stopPropagation() {},
  };
}

/**
 * Drags across a gesture surface: touch down at `from`, move to `to` in
 * `steps` moves, lift. Works on anything built on the library's drag gesture
 * (Slider, RangeSlider, Knob, Rating, ColorPicker, Joystick, …) because it
 * drives React Native's real `PanResponder` with complete touch events.
 *
 * Points are relative to the surface's top-left corner. The surface is laid
 * out first, as its measured box or the default 320×40 one.
 *
 * ```tsx
 * await drag(screen.getByTestId('knob'), { x: 20, y: 20 }, { x: 180, y: 20 });
 * ```
 */
export async function drag(
  element: ReactTestInstance,
  from: DragPoint,
  to: DragPoint,
  { steps = 4 }: DragOptions = {}
): Promise<void> {
  const surface = gestureSurface(element);
  const rect = completeRect(rectOfElement(surface));
  await fireLayout(surface, rect);

  const handlers = surface.props as ResponderProps;
  const count = Math.max(1, Math.floor(steps));
  let previous = from;
  await act(async () => {
    const down = touchEvent(rect, from, from, from, true);
    handlers.onStartShouldSetResponder?.(down);
    handlers.onResponderGrant?.(down);
    handlers.onResponderStart?.(down);
  });
  for (let index = 1; index <= count; index += 1) {
    const point = {
      x: from.x + ((to.x - from.x) * index) / count,
      y: from.y + ((to.y - from.y) * index) / count,
    };
    const last = previous;
    await act(async () => {
      handlers.onResponderMove?.(touchEvent(rect, from, last, point, true));
    });
    previous = point;
  }
  await act(async () => {
    const up = touchEvent(rect, from, previous, to, false);
    handlers.onResponderEnd?.(up);
    handlers.onResponderRelease?.(up);
  });
}

/**
 * Drags a `Slider` thumb to a value. Pass the element with the `slider` role
 * (`screen.getByRole('slider')`); for a `RangeSlider`, the thumb to move. The
 * drag starts on the thumb and ends where the track maps to `value`, so
 * `onChange` and `onChangeEnd` fire as they do for a finger.
 *
 * ```tsx
 * await dragSlider(screen.getByRole('slider', { name: 'Volume' }), 60);
 * expect(onChange).toHaveBeenLastCalledWith(60);
 * ```
 */
export async function dragSlider(
  slider: ReactTestInstance,
  value: number,
  options: DragSliderOptions = {}
): Promise<void> {
  const surface = gestureSurface(slider);
  const rect = completeRect(rectOfElement(surface));
  const props = slider.props;
  const style = (StyleSheet.flatten(props.style) ?? {}) as { width?: unknown; height?: unknown };
  // A RangeSlider bounds each thumb by its sibling, so the track's own range
  // is the widest one its thumbs report.
  const thumbs = surface.findAll((node) => isHost(node) && roleOf(node) === 'slider');
  const bound = (key: 'min' | 'max', fallback: number) => {
    const values = [slider, ...thumbs]
      .map((thumb) => Number(thumb.props[`aria-value${key}`] ?? thumb.props.accessibilityValue?.[key]))
      .filter((candidate) => Number.isFinite(candidate));
    return values.length ? Math[key](...values) : fallback;
  };
  const geometry = {
    rect,
    min: options.min ?? bound('min', 0),
    max: options.max ?? bound('max', 100),
    vertical: options.vertical ?? props['aria-orientation'] === 'vertical',
    inverted: options.inverted ?? false,
    rtl: (options.direction ?? sharedDirection.get()) === 'rtl',
    thumbSize: options.thumbSize ?? (typeof style.width === 'number' ? style.width : 0),
  };
  const current = Number(props['aria-valuenow'] ?? props.accessibilityValue?.now ?? geometry.min);
  await drag(surface, sliderPoint(geometry, current), sliderPoint(geometry, value), options);
}
