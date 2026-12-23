# useSetState

Hold an object in state and update it by shallow-merging partial objects.

## Metadata

- Import: `import { useSetState } from '@plocks/ui';`
- Since: 0.5.0
- Tags: object, merge, state, partial
- Docs: https://plocks.dev/hooks/useSetState
- Source: https://github.com/platform-blocks/plocks/tree/main/packages/ui/src/hooks/useSetState/useSetState.ts

## Definition

```ts
export type UseSetStateReturn<T extends object> = readonly [
  T,
  (patch: UseSetStatePatch<T>) => void,
];

export type UseSetStatePatch<T extends object> = Partial<T> | ((current: T) => Partial<T>);

export function useSetState<T extends object>(initialState: T | (() => T)): UseSetStateReturn<T>;
```

## Examples

### Partial updates

The setter merges the keys you pass into the current state, so each field updates without spreading the rest.

```tsx
import { Block, Input, Text, useSetState } from '@plocks/ui';

export function Demo() {
  const [profile, setProfile] = useSetState({ name: 'Ada', city: 'London' });

  return (
    <Block>
      <Input label="Name" value={profile.name} onChangeText={(name) => setProfile({ name })} />
      <Input label="City" value={profile.city} onChangeText={(city) => setProfile({ city })} />
      <Text size="sm" c="muted">{JSON.stringify(profile)}</Text>
    </Block>
  );
}
```
