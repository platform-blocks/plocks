import { act, renderHook } from '@testing-library/react-native';

import { useValidatedState } from '../useValidatedState';

const isEven = (value: number) => value % 2 === 0;

describe('useValidatedState', () => {
  it('validates the initial value', () => {
    const valid = renderHook(() => useValidatedState(2, isEven));
    expect(valid.result.current[0]).toEqual({ value: 2, lastValidValue: 2, valid: true });

    const invalid = renderHook(() => useValidatedState(3, isEven));
    expect(invalid.result.current[0]).toEqual({ value: 3, lastValidValue: undefined, valid: false });
  });

  it('uses initialValidationState instead of validating the initial value', () => {
    const validate = jest.fn(isEven);
    const { result } = renderHook(() => useValidatedState(3, validate, true));
    expect(validate).not.toHaveBeenCalled();
    expect(result.current[0]).toEqual({ value: 3, lastValidValue: 3, valid: true });
  });

  it('keeps the last valid value while the current one is invalid', () => {
    const { result } = renderHook(() => useValidatedState(2, isEven));
    act(() => result.current[1](5));
    expect(result.current[0]).toEqual({ value: 5, lastValidValue: 2, valid: false });
    act(() => result.current[1](8));
    expect(result.current[0]).toEqual({ value: 8, lastValidValue: 8, valid: true });
  });

  it('uses the latest validate with a stable setter', () => {
    const { result, rerender } = renderHook(
      ({ validate }: { validate: (value: number) => boolean }) => useValidatedState(2, validate),
      { initialProps: { validate: isEven } },
    );
    const setValue = result.current[1];
    rerender({ validate: (value: number) => value > 100 });
    expect(result.current[1]).toBe(setValue);
    act(() => setValue(4));
    expect(result.current[0].valid).toBe(false);
  });
});
