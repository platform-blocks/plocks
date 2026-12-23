import type React from 'react';
import type { DialogProvider, PlocksProviderProps, ToastProviderProps } from '@plocks/ui';

/** The i18n resources map `PlocksProvider` takes (`{ [locale]: { translation } }`). */
export type PlocksI18nResources = NonNullable<PlocksProviderProps['i18nResources']>;

/** Translations by key for one locale; nested dictionaries are addressed as `a.b`. */
export type PlocksMessages = PlocksI18nResources[string]['translation'];

/** A box in page coordinates. */
export interface TestRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** The conditions a test renders under. Every field is optional. */
export interface PlocksTestProviderOptions {
  /**
   * A custom theme: a partial override, an override that pins `colorScheme`,
   * or a `{ light, dark }` pair — whatever `PlocksProvider`'s `theme` takes.
   */
  theme?: PlocksProviderProps['theme'];
  /**
   * The colour scheme to render. Default `'light'`, so a test never follows
   * the machine it runs on. Pass `'auto'` to follow the (mocked) OS setting.
   */
  colorScheme?: 'light' | 'dark' | 'auto';
  /**
   * Text direction. Default `'ltr'`. `'rtl'` makes `useDirection().isRTL` true
   * and, on web, sets `dir="rtl"` on `<html>`; the next render resets it.
   */
  direction?: 'ltr' | 'rtl';
  /** The active locale. Default `'en'`. */
  locale?: string;
  /** The locale used for keys the active one lacks. Default `'en'`. */
  fallbackLocale?: string;
  /**
   * Translations for the active `locale`, by key (`{ 'dialog.close': 'Schließen' }`
   * or nested). Keys left out keep the library's built-in English text.
   */
  messages?: PlocksMessages;
  /** Full resources for several locales. `messages` is merged over the active locale. */
  i18nResources?: PlocksI18nResources;
  /**
   * Reduced motion. Default `true`: transitions are skipped, so overlays
   * appear and leave without a test waiting on them. Pass `false` to run the
   * animations, or `'system'` to follow the (mocked) OS setting.
   */
  reducedMotion?: boolean | 'system';
  /** Mount the overlay layer Popover, Menu, Tooltip and Select render into. Default `true`. */
  overlays?: boolean;
  /**
   * Mount the toast provider, so `useToast()` works. Default `true`. Pass an
   * object to configure it (`{ limit: 3 }`), or `false` to leave it out.
   */
  toasts?: boolean | Omit<ToastProviderProps, 'children'>;
  /**
   * Mount `DialogProvider` and `DialogRenderer`, so `useDialog()` and
   * `useSimpleDialog()` work. Default `true`. Pass an object to configure the
   * provider, or `false` to leave both out.
   */
  dialogs?: boolean | Omit<React.ComponentProps<typeof DialogProvider>, 'children'>;
  /**
   * Any other `PlocksProvider` prop (`haptics`, `withSafeAreaProvider`,
   * `serverViewport`, …). Applied last, so it wins over the options above.
   */
  providerProps?: Partial<Omit<PlocksProviderProps, 'children'>>;
  /**
   * A component rendered inside the plocks providers and around the element
   * under test — a navigation container, a query client, a store.
   */
  wrapper?: React.ComponentType<{ children: React.ReactNode }>;
}

/** What `getA11yState` reads from an element, on either platform. */
export interface A11yState {
  /** `aria-disabled` / `accessibilityState.disabled` / the DOM `disabled` property. */
  disabled: boolean;
  /** `aria-selected` / `accessibilityState.selected`; `undefined` when not set. */
  selected: boolean | undefined;
  /** `aria-expanded` / `accessibilityState.expanded`; `undefined` when not set. */
  expanded: boolean | undefined;
  /** `aria-checked` / `accessibilityState.checked` / the DOM `checked` property. */
  checked: boolean | 'mixed' | undefined;
  /** `aria-busy` / `accessibilityState.busy`. */
  busy: boolean;
}

/** Options of `advanceTimers`. */
export interface AdvanceTimersOptions {
  /**
   * The largest jump of the fake clock, in ms. Default 50. Time moves in steps
   * because each step's re-render schedules the next timers and animation
   * frames; one large jump runs only what was scheduled before it.
   */
  step?: number;
}
