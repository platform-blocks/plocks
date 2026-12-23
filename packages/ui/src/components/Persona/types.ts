import type React from 'react';
import type { ImageSourcePropType, ViewStyle } from 'react-native';

import type { BaseProps, ColorProp } from '../../core/types/base';

/** Availability states a persona can show. */
export type PersonaPresenceStatus = 'available' | 'away' | 'busy' | 'do-not-disturb' | 'offline' | 'unknown';

/**
 * A person's presence: a status, or a status plus whether they are out of
 * office (drawn as a hollow dot in the status color).
 */
export type PersonaPresenceValue =
  | PersonaPresenceStatus
  | {
      status: PersonaPresenceStatus;
      /** Out of office: the dot is drawn hollow and the label says so. */
      outOfOffice?: boolean;
    };

/** What the avatar shows when it is described by data rather than passed as an element. */
export interface PersonaAvatarConfig {
  /** Picture: a remote URL or a bundled asset. */
  src?: string | ImageSourcePropType;
  /** Initials shown without a picture. @default derived from `name` */
  initials?: string;
  /** Fill of the avatar circle behind the initials. */
  color?: ColorProp;
}

export type PersonaSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

export interface PersonaProps extends BaseProps<ViewStyle> {
  /** The person's name — the first, emphasised line, and the source of the default initials. */
  name: string;
  /** Second line (role, email, …). */
  secondaryText?: React.ReactNode;
  /** Third line. */
  tertiaryText?: React.ReactNode;
  /** Fourth line. */
  quaternaryText?: React.ReactNode;
  /**
   * The avatar: `{ src, initials, color }` rendered with `Avatar`, or any
   * element to use instead. Without it an avatar with initials derived from
   * `name` is shown.
   */
  avatar?: PersonaAvatarConfig | React.ReactNode;
  /** Availability, shown as a status dot on the avatar. */
  presence?: PersonaPresenceValue;
  /**
   * Accessible name of the presence dot.
   * @default the status in English ("Available", "Do not disturb, out of office")
   */
  presenceLabel?: string;
  /** Scales the avatar and the text. @default 'md' */
  size?: PersonaSize;
  /** Where the text sits relative to the avatar. @default 'after' */
  textPosition?: 'after' | 'before' | 'below';
  /**
   * Alignment of the text lines.
   * @default 'start' after the avatar, 'end' before it, 'center' below it
   */
  textAlign?: 'start' | 'center' | 'end';
  /**
   * Makes the whole persona pressable: it gets the `button` role, is focusable
   * on web and activates with Enter and Space.
   */
  onPress?: () => void;
  /** Disables `onPress` and dims the persona. @default false */
  disabled?: boolean;
  /** Content at the far end of the row (a menu button, a badge, …). */
  rightSection?: React.ReactNode;
  /**
   * Accessible name of a pressable persona.
   * @default the name, the text lines that are strings, and the presence label
   */
  accessibilityLabel?: string;
}
