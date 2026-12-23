import { useCallback, useMemo, useState } from 'react';

import { useLatestCallback } from '../../core/hooks/useLatestCallback';

export interface UseValidatedStateValue<T> {
  /** The current value, valid or not. */
  value: T;
  /** The most recent value that passed `validate`; `undefined` if none has yet. */
  lastValidValue: T | undefined;
  /** Whether `value` passes `validate`. */
  valid: boolean;
}

export type UseValidatedStateReturn<T> = readonly [
  UseValidatedStateValue<T>,
  (value: T) => void,
];

/**
 * State that validates every value it is given and remembers the last valid
 * one, so an input can show what the user typed while the rest of the screen
 * keeps using a value that is known to be good.
 *
 * `initialValidationState` skips validating the initial value (use it when
 * the initial value is known to be valid, or should count as valid). The
 * setter is stable; `validate` may be an inline function.
 *
 * @example
 * const [{ value, lastValidValue, valid }, setEmail] = useValidatedState(
 *   '',
 *   (text) => /^\S+@\S+$/.test(text),
 *   true,
 * );
 */
export function useValidatedState<T>(
  initialValue: T,
  // NoInfer: `T` comes from the initial value alone, so a pre-typed validator
  // does not pin it to a literal type.
  validate: (value: NoInfer<T>) => boolean,
  initialValidationState?: boolean,
): UseValidatedStateReturn<T> {
  const [state, setState] = useState<UseValidatedStateValue<T>>(() => {
    const valid = initialValidationState ?? validate(initialValue);
    return { value: initialValue, lastValidValue: valid ? initialValue : undefined, valid };
  });

  const runValidate = useLatestCallback(validate);

  const setValue = useCallback(
    (value: T) => {
      const valid = runValidate(value) === true;
      setState((current) => ({
        value,
        lastValidValue: valid ? value : current.lastValidValue,
        valid,
      }));
    },
    [runValidate],
  );

  return useMemo(() => [state, setValue] as const, [state, setValue]);
}
