import React from 'react';
import { Pressable, View } from 'react-native';
import type { ViewStyle } from 'react-native';

import { a11yProps } from '../../core/accessibility/a11yProps';
import { factory } from '../../core/factory';
import { webStyle } from '../../core/platform';
import { resolveAccentColor } from '../../core/theme/resolveColors';
import { useTheme } from '../../core/theme/ThemeProvider';
import type { SizeValue } from '../../core/theme/types';
import { extractStyleProps, useStyleProps } from '../../core/utils/spacing';
import { Avatar } from '../Avatar';
import { Indicator } from '../Indicator';
import { Text } from '../Text';
import { PRESENCE_COLOR, getInitials, getPresenceLabel, resolvePresence, type ResolvedPresence } from './presence';
import type { PersonaAvatarConfig, PersonaProps, PersonaSize } from './types';

interface PersonaMetrics {
  /** Diameter of the presence dot (the avatar's own size comes from `Avatar`). */
  dot: number;
  /** Font size of the name. */
  name: SizeValue;
  /** Font size of the other lines. */
  detail: SizeValue;
  /** Space between avatar and text. */
  gap: number;
}

const METRICS: Record<PersonaSize, PersonaMetrics> = {
  xs: { dot: 8, name: 'sm', detail: 'xs', gap: 6 },
  sm: { dot: 10, name: 'md', detail: 'sm', gap: 8 },
  md: { dot: 12, name: 'md', detail: 'sm', gap: 10 },
  lg: { dot: 14, name: 'lg', detail: 'md', gap: 12 },
  xl: { dot: 18, name: 'xl', detail: 'md', gap: 14 },
};

const ALIGN_ITEMS = { start: 'flex-start', center: 'center', end: 'flex-end' } as const;
const TEXT_ALIGN = { start: 'left', center: 'center', end: 'right' } as const;
const DIRECTION = { after: 'row', before: 'row-reverse', below: 'column' } as const;
const DEFAULT_TEXT_ALIGN = { after: 'start', before: 'end', below: 'center' } as const;

const POINTER = webStyle({ cursor: 'pointer' });

const isAvatarConfig = (avatar: PersonaProps['avatar']): avatar is PersonaAvatarConfig =>
  typeof avatar === 'object' && avatar !== null && !React.isValidElement(avatar) && !Array.isArray(avatar);

const isText = (node: React.ReactNode): node is string | number =>
  typeof node === 'string' || typeof node === 'number';

interface PresenceDotProps {
  presence: ResolvedPresence;
  size: number;
  label: string;
}

/**
 * The status dot. Solid for a plain status; hollow (ring only) when out of
 * office or offline; "do not disturb" carries a bar so it is not told apart
 * from "busy" by color alone.
 */
function PresenceDot({ presence, size, label }: PresenceDotProps) {
  const theme = useTheme();
  const surface = theme.backgrounds.surface;
  const neutral = presence.status === 'offline' || presence.status === 'unknown';
  const color = neutral
    ? theme.text.muted
    : resolveAccentColor(theme, PRESENCE_COLOR[presence.status]) ?? theme.text.muted;
  const hollow = presence.outOfOffice || presence.status === 'offline';
  const bar = presence.status === 'do-not-disturb';

  return (
    <Indicator
      size={size}
      color={hollow ? surface : color}
      borderColor={hollow ? color : surface}
      borderWidth={hollow ? Math.max(2, Math.round(size / 5)) : Math.max(1, Math.round(size / 8))}
      placement="bottom-right"
      accessibilityLabel={label}
    >
      {bar ? (
        <View style={{ width: '55%', height: Math.max(2, Math.round(size / 6)), borderRadius: 1, backgroundColor: hollow ? color : surface }} />
      ) : null}
    </Indicator>
  );
}

/**
 * A person's identity: avatar, presence and up to four lines of text. Pass
 * `onPress` to make the whole thing a button.
 */
export const Persona = factory<{ props: PersonaProps; ref: View }>((props, ref) => {
  const { styleProps, otherProps } = extractStyleProps(props);
  const {
    name,
    secondaryText,
    tertiaryText,
    quaternaryText,
    avatar,
    presence,
    presenceLabel,
    size = 'md',
    textPosition = 'after',
    textAlign = DEFAULT_TEXT_ALIGN[textPosition] ?? 'start',
    onPress,
    disabled = false,
    rightSection,
    accessibilityLabel,
    style,
    testID,
  } = otherProps;
  const spacing = useStyleProps(styleProps);
  const theme = useTheme();
  const metrics = METRICS[size] ?? METRICS.md;
  const avatarSize = METRICS[size] ? size : 'md';

  const resolvedPresence = resolvePresence(presence);
  const spokenPresence = resolvedPresence ? presenceLabel ?? getPresenceLabel(resolvedPresence) : undefined;

  let avatarNode: React.ReactNode;
  if (avatar != null && avatar !== false && !isAvatarConfig(avatar)) {
    avatarNode = avatar;
  } else {
    const config = isAvatarConfig(avatar) ? avatar : {};
    avatarNode = (
      <Avatar
        size={avatarSize}
        src={config.src}
        fallback={config.initials ?? getInitials(name)}
        bg={config.color}
      />
    );
  }

  const lines: Array<[key: string, node: React.ReactNode]> = [
    ['secondary', secondaryText],
    ['tertiary', tertiaryText],
    ['quaternary', quaternaryText],
  ];
  const ta = TEXT_ALIGN[textAlign] ?? 'left';

  const body = (
    <>
      <View style={{ flexDirection: DIRECTION[textPosition] ?? 'row', alignItems: 'center', gap: metrics.gap, flexShrink: 1 }}>
        {/* Sized by the avatar, so the dot sits on the avatar's own corner. */}
        <View style={{ position: 'relative' }}>
          {avatarNode}
          {resolvedPresence && spokenPresence !== undefined ? (
            <PresenceDot presence={resolvedPresence} size={metrics.dot} label={spokenPresence} />
          ) : null}
        </View>
        <View style={{ flexShrink: 1, alignItems: ALIGN_ITEMS[textAlign] ?? 'flex-start' }}>
          <Text size={metrics.name} fw="semibold" ta={ta}>{name}</Text>
          {lines.map(([key, node], index) =>
            node == null || node === '' || node === false ? null : isText(node) ? (
              <Text key={key} size={metrics.detail} c={index === 0 ? theme.text.secondary : theme.text.muted} ta={ta}>
                {node}
              </Text>
            ) : (
              <React.Fragment key={key}>{node}</React.Fragment>
            )
          )}
        </View>
      </View>
      {rightSection != null ? <View style={{ marginStart: 'auto' }}>{rightSection}</View> : null}
    </>
  );

  const rootStyle: ViewStyle = { flexDirection: 'row', alignItems: 'center', gap: metrics.gap };

  if (!onPress) {
    return (
      <View ref={ref} testID={testID} style={[rootStyle, spacing, style]} {...a11yProps({ label: accessibilityLabel })}>
        {body}
      </View>
    );
  }

  const spoken =
    accessibilityLabel ??
    [name, ...lines.map(([, node]) => (isText(node) ? String(node) : '')), spokenPresence]
      .filter((part) => part !== undefined && part !== '')
      .join(', ');

  return (
    <Pressable
      ref={ref}
      testID={testID}
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        rootStyle,
        disabled ? { opacity: 0.5 } : POINTER,
        pressed && !disabled ? { opacity: 0.7 } : null,
        spacing,
        style,
      ]}
      {...a11yProps({ role: 'button', label: spoken, disabled })}
    >
      {body}
    </Pressable>
  );
}, { displayName: 'Persona' });
