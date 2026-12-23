import type { A11yState } from './types';

const STATE_KEYS = ['disabled', 'selected', 'expanded', 'checked', 'busy'] as const;

/** `"true"` / `"false"` / `"mixed"` / booleans → a boolean, `'mixed'` or `undefined`. */
export function toTriState(value: unknown): boolean | 'mixed' | undefined {
  if (value === true || value === 'true') return true;
  if (value === false || value === 'false') return false;
  if (value === 'mixed') return 'mixed';
  return undefined;
}

export function toBoolean(value: unknown): boolean | undefined {
  const state = toTriState(value);
  return state === 'mixed' ? undefined : state;
}

/** Throws when `actual` differs from `expected` on any key `expected` names. */
export function assertA11yState(actual: A11yState, expected: Partial<A11yState>, describe: () => string): void {
  const mismatches = STATE_KEYS.filter((key) => key in expected && expected[key] !== actual[key]);
  if (mismatches.length === 0) return;
  const lines = mismatches.map(
    (key) => `  ${key}: expected ${String(expected[key])}, received ${String(actual[key])}`
  );
  const error = new Error(`Accessibility state of ${describe()} does not match:\n${lines.join('\n')}`);
  // Point the stack at the caller of expectA11yState, not at this helper.
  Error.captureStackTrace?.(error, assertA11yState);
  throw error;
}
