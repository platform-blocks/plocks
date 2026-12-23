# Persona

Persona shows a person's avatar, presence status and up to four lines of identifying text.

## Metadata

- Import: `import { Persona } from '@plocks/ui';`
- Since: 0.5.0
- Tags: persona, user, avatar, presence, identity, profile
- Docs: https://plocks.dev/components/Persona
- Source: https://github.com/platform-blocks/plocks/tree/main/packages/ui/src/components/Persona

## Props

- `name` (required): string — The person's name — the first, emphasised line, and the source of the default initials.
- `secondaryText`: React.ReactNode — Second line (role, email, …).
- `tertiaryText`: React.ReactNode — Third line.
- `quaternaryText`: React.ReactNode — Fourth line.
- `avatar`: PersonaAvatarConfig | React.ReactNode — The avatar: `{ src, initials, color }` rendered with `Avatar`, or any element to use instead. Without it an avatar with initials derived from `name` is shown.
- `presence`: PersonaPresenceValue — Availability, shown as a status dot on the avatar.
- `presenceLabel`: string = the status in English ("Available", "Do not disturb, out of office") — Accessible name of the presence dot.
- `size`: 'xs' | 'sm' | 'md' | 'lg' | 'xl' = 'md' — Scales the avatar and the text. @default 'md'
- `textPosition`: 'after' | 'before' | 'below' = 'after' — Where the text sits relative to the avatar. @default 'after'
- `textAlign`: 'start' | 'center' | 'end' = 'start' after the avatar, 'end' before it, 'center' below it — Alignment of the text lines.
- `onPress`: () => void — Makes the whole persona pressable: it gets the `button` role, is focusable on web and activates with Enter and Space.
- `disabled`: boolean = false — Disables `onPress` and dims the persona. @default false
- `rightSection`: React.ReactNode — Content at the far end of the row (a menu button, a badge, …).
- `accessibilityLabel`: string = the name, the text lines that are strings, and the presence label — Accessible name of a pressable persona.
- `w`: DimensionProp — Width
- `h`: DimensionProp — Height
- `miw`: DimensionProp — Minimum width
- `maw`: DimensionProp — Maximum width
- `mih`: DimensionProp — Minimum height
- `mah`: DimensionProp — Maximum height
- `bg`: ThemeColor — Background: a `theme.backgrounds` token (`'surface'`, `'subtle'`, `'elevated'`…), a palette name (its subtle tint), `'primary.5'` shade syntax, or any CSS color.
- `opacity`: number — Opacity, `0`–`1`

Also accepts the shared props — base (`style` `testID`), spacing (`m` `mt` `mr` `mb` `ml` `mx` `my` `p` `pt` `pr` `pb` `pl` `px` `py`), visibility (`lightHidden` `darkHidden` `hiddenFrom` `visibleFrom`): https://plocks.dev/llms/guides/shared-props.md

## Types

```ts
export interface PersonaAvatarConfig {
  /** Picture: a remote URL or a bundled asset. */
  src?: string | ImageSourcePropType;
  /** Initials shown without a picture. @default derived from `name` */
  initials?: string;
  /** Fill of the avatar circle behind the initials. */
  color?: ColorProp;
}

export type PersonaPresenceValue =
  | PersonaPresenceStatus
  | {
      status: PersonaPresenceStatus;
      /** Out of office: the dot is drawn hollow and the label says so. */
      outOfOffice?: boolean;
    };
```

## Examples

### Basics

A name, supporting lines and a presence dot. Initials are derived from `name` when no avatar is given.

```tsx
import { Persona } from '@plocks/ui';

export function Demo() {
  return (
    <Persona
      name="Ada Lovelace"
      secondaryText="Staff Engineer"
      tertiaryText="Analytical Engines"
      presence="available"
    />
  );
}
```

### Presence

`presence` takes a status, or `{ status, outOfOffice }` for the hollow out-of-office dot.

```tsx
import { Flex, Persona } from '@plocks/ui';

export function Demo() {
  return (
    <Flex direction="column" gap="md">
      <Persona name="Ada Lovelace" secondaryText="Available" presence="available" />
      <Persona name="Grace Hopper" secondaryText="Away" presence="away" />
      <Persona name="Alan Turing" secondaryText="Busy" presence="busy" />
      <Persona name="Katherine Johnson" secondaryText="Do not disturb" presence="do-not-disturb" />
      <Persona name="Linus Torvalds" secondaryText="Offline" presence="offline" />
      <Persona name="Margaret Hamilton" secondaryText="Out of office" presence={{ status: 'away', outOfOffice: true }} />
    </Flex>
  );
}
```

### Sizes

`size` scales the avatar, the presence dot and the text together.

```tsx
import { Flex, Persona } from '@plocks/ui';

export function Demo() {
  return (
    <Flex direction="column" gap="md">
      <Persona size="xs" name="Ada Lovelace" secondaryText="Staff Engineer" presence="available" />
      <Persona size="sm" name="Ada Lovelace" secondaryText="Staff Engineer" presence="available" />
      <Persona size="md" name="Ada Lovelace" secondaryText="Staff Engineer" presence="available" />
      <Persona size="lg" name="Ada Lovelace" secondaryText="Staff Engineer" presence="available" />
      <Persona size="xl" name="Ada Lovelace" secondaryText="Staff Engineer" presence="available" />
    </Flex>
  );
}
```

### Text Position

`textPosition` places the text after, before or below the avatar.

```tsx
import { Flex, Persona } from '@plocks/ui';

export function Demo() {
  return (
    <Flex gap="xl" align="center" wrap="wrap">
      <Persona name="Ada Lovelace" secondaryText="Staff Engineer" textPosition="after" />
      <Persona name="Ada Lovelace" secondaryText="Staff Engineer" textPosition="before" />
      <Persona name="Ada Lovelace" secondaryText="Staff Engineer" textPosition="below" />
    </Flex>
  );
}
```

### Pressable

`onPress` turns the persona into a button. `rightSection` sits at the far end of the row.

```tsx
import { useState } from 'react';
import { Icon, Persona } from '@plocks/ui';

export function Demo() {
  const [selected, setSelected] = useState(false);

  return (
    <Persona
      name="Grace Hopper"
      secondaryText="grace@example.com"
      avatar={{ initials: 'GH', color: 'primary.5' }}
      presence="busy"
      onPress={() => setSelected((current) => !current)}
      rightSection={selected ? <Icon name="check" size={18} color="primary" /> : null}
      w={280}
    />
  );
}
```
