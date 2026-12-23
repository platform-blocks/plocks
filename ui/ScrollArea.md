# ScrollArea

ScrollArea provides a scrollable container with named layout and spacing props.

## Metadata

- Import: `import { ScrollArea } from '@plocks/ui';`
- Since: 0.1.0
- Docs: https://plocks.dev/components/ScrollArea
- Source: https://github.com/platform-blocks/plocks/tree/main/packages/ui/src/components/ScrollArea

## Props

- `children`: React.ReactNode
- `contentProps`: ContentProps — Layout and spacing of the scrollable content.
- `contentContainerStyle`: ScrollViewProps['contentContainerStyle'] — Escape hatch for native ScrollView content behavior.
- `scrollFade`: ScrollAreaFade = false — Fades the content out at an edge while more content is hidden past it; the fade goes away once that edge is reached. `true` fades whichever edges have hidden content, `'x'` only left/right, `'y'` only top/bottom. Web: a CSS `mask-image` on the viewport, so the content truly becomes transparent (the scrollbar fades with it). Native: there is no mask without an extra dependency, so a gradient from `scrollFadeColor` to transparent is laid over each edge instead — it only looks like a fade when that color matches what is behind the ScrollArea. The native overlays never take touches.
- `scrollFadeSize`: number = 32 — Length of the fade in px.
- `scrollFadeColor`: string = the ScrollArea's own `bg`, else the background of the nearest enclosing Surface (the page when there is none) — Native only: the color the edge overlays fade into — a `bg` token (`'surface'`, `'subtle'`, …), palette shade or any color. Ignored on web, where the fade is a real mask.
- `w`: DimensionProp — Width
- `h`: DimensionProp — Height
- `miw`: DimensionProp — Minimum width
- `maw`: DimensionProp — Maximum width
- `mih`: DimensionProp — Minimum height
- `mah`: DimensionProp — Maximum height
- `bg`: ThemeColor — Background: a `theme.backgrounds` token (`'surface'`, `'subtle'`, `'elevated'`…), a palette name (its subtle tint), `'primary.5'` shade syntax, or any CSS color.
- `opacity`: number — Opacity, `0`–`1`
- `radius`: RadiusValue — Border radius: a `theme.radii` token, px number, `'none'` or `'full'`.
- `borderWidth`: number — Border width
- `borderColor`: string — Border color
- `borderTopWidth`: number
- `borderRightWidth`: number
- `borderBottomWidth`: number
- `borderLeftWidth`: number
- `borderTopColor`: string
- `borderRightColor`: string
- `borderBottomColor`: string
- `borderLeftColor`: string
- `borderTopLeftRadius`: number
- `borderTopRightRadius`: number
- `borderBottomLeftRadius`: number
- `borderBottomRightRadius`: number
- `borderStyle`: ViewStyle['borderStyle']
- `overflow`: ViewStyle['overflow']
- `aspectRatio`: number
- `touchAction`: 'auto' | 'none' | 'pan-x' | 'pan-y' | 'manipulation' — Web touch gesture handling; useful for drag surfaces.
- `translateX`: number — Small horizontal visual offset without affecting surrounding layout.
- `translateY`: number — Small vertical visual offset without affecting surrounding layout.
- `rotate`: string — Rotation around the block center, such as `"45deg"`.
- `shadow`: ShadowToken — Shadow: a `theme.shadows` token.
- `fullWidth`: boolean — Whether to take full width (100%) - shorthand for w="full"; an explicit `w` wins
- `fluid`: boolean — Makes block take full available height (flex: 1) - useful for scrollable containers
- `grow`: boolean | number — Flex grow
- `shrink`: boolean | number — Flex shrink
- `basis`: number | string — Flex basis
- `direction`: 'row' | 'column' | 'row-reverse' | 'column-reverse' — Flex direction
- `align`: 'stretch' | 'flex-start' | 'flex-end' | 'center' | 'baseline' — Align items
- `alignSelf`: ViewStyle['alignSelf'] — Alignment of this block within its parent.
- `justify`: 'flex-start' | 'flex-end' | 'center' | 'space-between' | 'space-around' | 'space-evenly' — Justify content
- `wrap`: boolean | 'nowrap' | 'wrap' | 'wrap-reverse' — Flex wrap
- `gap`: number | 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' — Gap between children (`theme.spacing` token or px). Defaults to `'sm'`; pass `0` to remove it.
- `position`: 'relative' | 'absolute' — Position type
- `top`: number | string — Top position
- `right`: number | string — Right position (physical; use `end` to mirror in right-to-left layouts)
- `bottom`: number | string — Bottom position
- `left`: number | string — Left position (physical; use `start` to mirror in right-to-left layouts)
- `inset`: number | string — Shorthand for all four physical insets.
- `start`: number | string — Start inset (logical: left in LTR, right in RTL)
- `end`: number | string — End inset (logical: right in LTR, left in RTL)
- `zIndex`: number — Z-index
- `flex`: boolean | number — Whether to render as a flex container

Plus the `Block` props (`className` `onPress` `onLongPress` `onPressIn` `onPressOut` `delayLongPress` `pressedStyle` `onMouseEnter` `onMouseLeave` `disabled`): https://plocks.dev/llms/components/Block.md

Also accepts the shared props — base (`style` `testID`), spacing (`m` `mt` `mr` `mb` `ml` `mx` `my` `p` `pt` `pr` `pb` `pl` `px` `py`), visibility (`lightHidden` `darkHidden` `hiddenFrom` `visibleFrom`): https://plocks.dev/llms/guides/shared-props.md

## Types

```ts
type ContentProps = BlockStyleProps & StyleProps;

export type ScrollAreaFade = boolean | 'x' | 'y';
```

## Examples

### Basics

ScrollArea provides a scrollable container with named layout and spacing props.

```tsx
import { Block, ScrollArea, Text } from '@plocks/ui';

export function Demo() {
  return (
    <ScrollArea fullWidth h={180} contentProps={{ p: 'md', gap: 'sm' }}>
      {Array.from({ length: 8 }, (_, index) => (
        <Block key={index} bg="subtle" p="sm">
          <Text>Item {index + 1}</Text>
        </Block>
      ))}
    </ScrollArea>
  );
}
```

### Scroll fade

`scrollFade` fades the content at an edge while more is hidden past it, and removes the fade once that edge is reached. On native the fade blends into `scrollFadeColor`.

```tsx
import { Block, ScrollArea, Text } from '@plocks/ui';

export function Demo() {
  return (
    <ScrollArea fullWidth h={180} scrollFade scrollFadeSize={40} contentProps={{ p: 'md', gap: 'sm' }}>
      {Array.from({ length: 12 }, (_, index) => (
        <Block key={index} bg="subtle" p="sm">
          <Text>Item {index + 1}</Text>
        </Block>
      ))}
    </ScrollArea>
  );
}
```
