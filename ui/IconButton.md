# IconButton

IconButton triggers an action with an icon instead of a text label. `variant="none"` draws just the icon on a square, chrome-free hit area and keeps the button role, focus ring and press feedback.

## Metadata

- Import: `import { IconButton } from '@plocks/ui';`
- Since: 0.1.0
- Tags: button, icon, clickable, action
- Docs: https://plocks.dev/components/IconButton
- Source: https://github.com/platform-blocks/plocks/tree/main/packages/ui/src/components/IconButton

## Props

- `icon` (required): string | ExternalIconComponent | React.ReactElement — Icon to render. Accepts a registry name, or an external icon library component/element (e.g. a Tabler icon) for use without registration.
- `variant`: 'default' | 'filled' | 'secondary' | 'outline' | 'ghost' | 'gradient' | 'none' = 'default' — Button visual variant. `default` is the neutral button, matching `Button`; a solid primary fill is opt-in via `filled`. `none` draws only the icon (secondary text color, or `color`) on a square, chrome-free hit area of the `size`'s height, keeping the button role, focus ring and press feedback — for icon toggles inside toolbars, chips and custom rows.
- `color`: ColorProp — Tint for the button: a palette token (`'primary'`), `'primary.6'` shade syntax, or any CSS color. `filled`, `secondary` and `outline` tint the container; `ghost` and the neutral `default`/`none` keep their chrome and tint only the icon.
- `iconColor`: ColorProp — Explicit icon color override (else derived automatically from variant & color)
- `iconVariant`: IconProps['variant'] — Icon variant override
- `iconSize`: IconProps['size'] — Icon size override (defaults to half the button height)
- `accessibilityLabel`: string — Accessible name. Icon-only buttons need one: pass this, or a `tooltip` (whose text is then used as the name). A dev warning fires when neither is set.
- `styles`: StylesProp<Slot, Props> — Style overrides for the component's named parts. Applied after the component's own styles, and after `theme.components[name].styles`.
- `w`: DimensionProp — Width
- `h`: DimensionProp — Height
- `miw`: DimensionProp — Minimum width
- `maw`: DimensionProp — Maximum width
- `mih`: DimensionProp — Minimum height
- `mah`: DimensionProp — Maximum height
- `bg`: ThemeColor — Background: a `theme.backgrounds` token (`'surface'`, `'subtle'`, `'elevated'`…), a palette name (its subtle tint), `'primary.5'` shade syntax, or any CSS color.
- `opacity`: number — Opacity, `0`–`1`

Plus the `Button` props (`onPress` `onPressIn` `onPressOut` `onHoverIn` `onHoverOut` `onLongPress` `onLayout` `size` `disabled` `loading` `fullWidth` `flex` `tooltip` `transitionDuration` `accessibilityHint`): https://plocks.dev/llms/components/Button.md

Also accepts the shared props — base (`style` `testID`), spacing (`m` `mt` `mr` `mb` `ml` `mx` `my` `p` `pt` `pr` `pb` `pl` `px` `py`), `radius`, `shadow`, visibility (`lightHidden` `darkHidden` `hiddenFrom` `visibleFrom`): https://plocks.dev/llms/guides/shared-props.md

## Examples

### Basics

IconButton triggers an action with an icon instead of a text label.

```tsx
import { IconButton, Row } from '@plocks/ui';

export function Demo() {
  return (
    <Row gap="md" align="center" wrap="wrap">
      <IconButton icon="home" tooltip="Home" />
      <IconButton icon="bell" variant="filled" tooltip="Notifications" />
      <IconButton icon="heart" variant="secondary" tooltip="Favorite" />
      <IconButton icon="settings" variant="outline" tooltip="Settings" />
      <IconButton icon="search" variant="ghost" tooltip="Search" />
      <IconButton icon="star" variant="gradient" tooltip="Star" />
    </Row>
  );
}
```

### Variants

Compare every IconButton visual variant with the same icon and size.

```tsx
import { IconButton, Row } from '@plocks/ui';

const variants = ['default', 'filled', 'secondary', 'outline', 'ghost', 'gradient', 'none'] as const;

export function Demo() {
  return (
    <Row gap="sm" align="center" wrap="wrap">
      {variants.map(variant => (
        <IconButton key={variant} icon="heart" variant={variant} accessibilityLabel={`${variant} icon button`} tooltip={variant} />
      ))}
    </Row>
  );
}
```

### Styles API

`styles` targets the icon button's named parts: `root`, `icon` and `loader`. Set the same object on `theme.components.IconButton.styles` to restyle every icon button.

```tsx
import { IconButton } from '@plocks/ui';

export function Demo() {
  return (
    <IconButton
      icon="star"
      variant="outline"
      tooltip="Favorite"
      styles={{
        root: { borderWidth: 2, borderStyle: 'dashed' },
        icon: { transform: [{ rotate: '15deg' }] },
      }}
    />
  );
}
```
