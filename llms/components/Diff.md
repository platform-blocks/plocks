# Diff

Compare two strings in unified or split view. Use word or character granularity to highlight edits within lines and contextLines to collapse unchanged lines.

## Metadata

- Import: `import { Diff } from '@plocks/code';`
- Install: `npm install @plocks/code` — a separate package from `@plocks/ui`
- Since: 0.4.0
- Docs: https://plocks.dev/components/Diff
- Source: https://github.com/platform-blocks/plocks/tree/main/packages/code/src/components/Diff

## Props

- `previousValue` (required): string
- `currentValue` (required): string
- `mode`: 'unified' | 'split'
- `granularity`: 'line' | 'word' | 'character'
- `contextLines`: number — Unchanged lines to retain on either side of a change. Defaults to all.
- `style`: StyleProp<ViewStyle>
- `testID`: string

## Examples

### Basics

Compare two strings in unified or split view. Use word or character granularity to highlight edits within lines and contextLines to collapse unchanged lines.

```tsx
import { Diff } from '@plocks/code';

export function Demo() {
  return (
    <Diff
      previousValue={'Hello Ada\nGood morning\n'}
      currentValue={'Hello Ada\nGood evening\n'}
      granularity="word"
    />
  );
}
```
