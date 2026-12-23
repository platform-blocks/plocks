import { assertA11yState, toBoolean, toTriState } from '../shared/a11y';
import type { A11yState } from '../shared/types';

function describeElement(element: Element): string {
  const role = element.getAttribute('role');
  const label = element.getAttribute('aria-label') ?? element.textContent?.trim().slice(0, 40);
  return `<${element.tagName.toLowerCase()}${role ? ` role="${role}"` : ''}${label ? ` name="${label}"` : ''}>`;
}

/**
 * The accessibility state of a DOM element, from its ARIA attributes and, for
 * native form controls, its `disabled` / `checked` properties. `disabled` is
 * also inherited from an ancestor with `aria-disabled="true"`.
 *
 * ```tsx
 * expect(getA11yState(screen.getByRole('combobox', { name: 'Sport' })).expanded).toBe(true);
 * ```
 */
export function getA11yState(element: Element): A11yState {
  const control = element as Partial<HTMLInputElement>;
  const disabled =
    control.disabled === true || element.closest('[aria-disabled="true"]') !== null || element.closest('fieldset[disabled]') !== null;
  const nativeChecked =
    element instanceof HTMLInputElement && (element.type === 'checkbox' || element.type === 'radio')
      ? element.indeterminate
        ? ('mixed' as const)
        : element.checked
      : undefined;
  return {
    disabled,
    selected: toBoolean(element.getAttribute('aria-selected')),
    expanded: toBoolean(element.getAttribute('aria-expanded')),
    checked: toTriState(element.getAttribute('aria-checked')) ?? nativeChecked,
    busy: toBoolean(element.getAttribute('aria-busy')) ?? false,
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
export function expectA11yState(element: Element, expected: Partial<A11yState>): void {
  assertA11yState(getA11yState(element), expected, () => describeElement(element));
}

/** True when the element, or an ancestor, is disabled. */
export const isDisabled = (element: Element): boolean => getA11yState(element).disabled;
/** True when the element has `aria-selected="true"`. */
export const isSelected = (element: Element): boolean => getA11yState(element).selected === true;
/** True when the element has `aria-expanded="true"`. */
export const isExpanded = (element: Element): boolean => getA11yState(element).expanded === true;
/** True when the element is checked (`'mixed'` counts as not checked). */
export const isChecked = (element: Element): boolean => getA11yState(element).checked === true;
