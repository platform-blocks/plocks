# useValidatedState

Validate a value every time it is set and keep the last value that passed.

## Metadata

- Import: `import { useValidatedState } from '@plocks/ui';`
- Since: 0.5.0
- Tags: validation, state, input
- Docs: https://plocks.dev/hooks/useValidatedState
- Source: https://github.com/platform-blocks/plocks/tree/main/packages/ui/src/hooks/useValidatedState/useValidatedState.ts

## Definition

```ts
export type UseValidatedStateReturn<T> = readonly [
  UseValidatedStateValue<T>,
  (value: T) => void,
];

export interface UseValidatedStateValue<T> {
  /** The current value, valid or not. */
  value: T;
  /** The most recent value that passed `validate`; `undefined` if none has yet. */
  lastValidValue: T | undefined;
  /** Whether `value` passes `validate`. */
  valid: boolean;
}

export function useValidatedState<T>(initialValue: T, // NoInfer: `T` comes from the initial value alone, so a pre-typed validator // does not pin it to a literal type. validate: (value: NoInfer<T>) => boolean, initialValidationState?: boolean): UseValidatedStateReturn<T>;
```

## Examples

### Validated email

The input shows `value` as typed, `valid` drives the error, and `lastValidValue` keeps the most recent address that passed.

```tsx
import { Block, Input, Text, useValidatedState } from '@plocks/ui';

export function Demo() {
  const [{ value, lastValidValue, valid }, setEmail] = useValidatedState(
    'ada@example.com',
    (text) => /^\S+@\S+\.\S+$/.test(text),
    true,
  );

  return (
    <Block>
      <Input
        label="Email"
        value={value}
        onChangeText={setEmail}
        error={valid ? undefined : 'Enter a valid email'}
      />
      <Text size="sm" c="muted">Last valid: {lastValidValue ?? '—'}</Text>
    </Block>
  );
}
```
