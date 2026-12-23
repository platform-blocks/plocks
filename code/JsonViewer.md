# JsonViewer

Inspect a JSON value, expand nested arrays and objects, and copy individual values.

## Metadata

- Import: `import { JsonViewer } from '@plocks/code';`
- Install: `npm install @plocks/code` — a separate package from `@plocks/ui`
- Since: 0.4.0
- Docs: https://plocks.dev/components/JsonViewer
- Source: https://github.com/platform-blocks/plocks/tree/main/packages/code/src/components/JsonViewer

## Props

- `value` (required): JsonValue
- `rootLabel`: string
- `defaultExpandedDepth`: number
- `withCopy`: boolean
- `h`: DimensionProp — Height

Plus the `Tree` props (`expandAll` `virtualized`): https://plocks.dev/llms/components/Tree.md

Also accepts the shared props — base (`style` `testID`): https://plocks.dev/llms/guides/shared-props.md

## Types

```ts
export type JsonValue =
  null | string | number | boolean | readonly JsonValue[] | { readonly [key: string]: JsonValue };
```

## Examples

### Basics

Inspect a JSON value, expand nested arrays and objects, and copy individual values.

```tsx
import { JsonViewer } from '@plocks/code';

export function Demo() {
  return <JsonViewer value={{ name: 'Plocks', platforms: ['iOS', 'Android', 'web'], enabled: true }} />;
}
```
