# useDeviceLocale

Read the preferred locale to seed a language picker. It updates on browser language changes and rechecks when a native app resumes. Server renders return null.

## Metadata

- Import: `import { useDeviceLocale } from '@plocks/ui';`
- Since: 0.4.0
- Docs: https://plocks.dev/hooks/useDeviceLocale
- Source: https://github.com/platform-blocks/plocks/tree/main/packages/ui/src/hooks/useDeviceLocale/index.ts

## Definition

```ts
export function useDeviceLocale(): string | null;
```

## Examples

### Basics

Read the preferred locale to seed a language picker. It updates on browser language changes and rechecks when a native app resumes. Server renders return null.

```tsx
import { useDeviceLocale, Text } from '@plocks/ui';

export function Demo() {
  return <Text>{useDeviceLocale() ?? 'Detecting locale'}</Text>;
}
```
