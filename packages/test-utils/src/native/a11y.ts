import type { ReactTestInstance } from 'react-test-renderer';

import { assertA11yState, toBoolean, toTriState } from '../shared/a11y';
import type { A11yState } from '../shared/types';
import { describeElement } from './tree';

function ownDisabled(node: ReactTestInstance): boolean | undefined {
  return toBoolean(node.props['aria-disabled']) ?? toBoolean(node.props.accessibilityState?.disabled);
}

/**
 * The accessibility state of an element, read the same way whichever form the
 * component used: React Native turns `aria-*` props into `accessibilityState`
 * on a `Pressable`, and leaves them as `aria-*` on a plain `View`.
 *
 * Pass the element that carries the role (`getByRole(...)`), not a `Text`
 * inside it. `disabled` is also inherited from a disabled ancestor.
 *
 * ```tsx
 * expect(getA11yState(screen.getByRole('button', { name: 'Sport' })).expanded).toBe(true);
 * ```
 */
export function getA11yState(element: ReactTestInstance): A11yState {
  const state = element.props.accessibilityState ?? {};
  let disabled = ownDisabled(element);
  for (let node = element.parent; disabled !== true && node; node = node.parent) {
    if (typeof node.type === 'string' && ownDisabled(node) === true) disabled = true;
  }
  return {
    disabled: disabled ?? false,
    selected: toBoolean(element.props['aria-selected']) ?? toBoolean(state.selected),
    expanded: toBoolean(element.props['aria-expanded']) ?? toBoolean(state.expanded),
    checked: toTriState(element.props['aria-checked']) ?? toTriState(state.checked),
    busy: toBoolean(element.props['aria-busy']) ?? toBoolean(state.busy) ?? false,
  };
}

/**
 * Asserts the accessibility state of an element; only the keys given are
 * compared. Throws with the differences otherwise.
 *
 * ```tsx
 * expectA11yState(screen.getByRole('option', { name: 'Tennis' }), { selected: true, disabled: false });
 * ```
 */
export function expectA11yState(element: ReactTestInstance, expected: Partial<A11yState>): void {
  assertA11yState(getA11yState(element), expected, () => describeElement(element));
}

/** True when the element, or an ancestor, is disabled. */
export const isDisabled = (element: ReactTestInstance): boolean => getA11yState(element).disabled;
/** True when the element is selected (`aria-selected` / `accessibilityState.selected`). */
export const isSelected = (element: ReactTestInstance): boolean => getA11yState(element).selected === true;
/** True when the element is expanded (`aria-expanded` / `accessibilityState.expanded`). */
export const isExpanded = (element: ReactTestInstance): boolean => getA11yState(element).expanded === true;
/** True when the element is checked (`'mixed'` counts as not checked). */
export const isChecked = (element: ReactTestInstance): boolean => getA11yState(element).checked === true;
