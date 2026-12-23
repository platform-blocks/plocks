import React from 'react';
import { DialogProvider, DialogRenderer, PlocksProvider } from '@plocks/ui';
import type { PlocksProviderProps } from '@plocks/ui';

import type { PlocksI18nResources, PlocksTestProviderOptions } from './types';

/** `PlocksProvider` props for a set of test options. */
export function resolveProviderProps(options: PlocksTestProviderOptions = {}): Omit<PlocksProviderProps, 'children'> {
  const {
    theme,
    colorScheme = 'light',
    direction = 'ltr',
    locale = 'en',
    fallbackLocale = 'en',
    messages,
    i18nResources,
    reducedMotion = true,
    overlays = true,
    toasts = true,
    providerProps,
  } = options;

  let resources: PlocksI18nResources | undefined = i18nResources;
  if (messages) {
    resources = {
      ...i18nResources,
      [locale]: { translation: { ...i18nResources?.[locale]?.translation, ...messages } },
    };
  }

  return {
    theme,
    colorSchemeMode: colorScheme,
    direction: { initialDirection: direction },
    locale,
    fallbackLocale,
    i18nResources: resources,
    reducedMotion,
    withOverlays: overlays,
    toast: toasts === true ? undefined : toasts,
    ...providerProps,
  };
}

/** Props of {@link PlocksTestProvider}: the test options and the tree to wrap. */
export interface PlocksTestProviderProps extends PlocksTestProviderOptions {
  children?: React.ReactNode;
}

/**
 * Everything a plocks component needs around it in a test: `PlocksProvider`
 * (theme, overlays, toasts, i18n, direction, reduced motion, safe area) and the
 * dialog provider with its renderer. `renderWithPlocks` wraps with this; use it
 * directly with another renderer.
 *
 * ```tsx
 * renderer.create(<PlocksTestProvider colorScheme="dark"><Screen /></PlocksTestProvider>);
 * ```
 */
export function PlocksTestProvider({ children, ...options }: PlocksTestProviderProps) {
  const { dialogs = true, wrapper: Wrapper } = options;
  // Resolved once per options identity would need a deep compare; the props
  // are primitives and caller-owned objects, which PlocksProvider keys on.
  const providerProps = resolveProviderProps(options);

  let tree: React.ReactNode = Wrapper ? <Wrapper>{children}</Wrapper> : children;
  if (dialogs) {
    tree = (
      <DialogProvider {...(dialogs === true ? null : dialogs)}>
        {tree}
        <DialogRenderer />
      </DialogProvider>
    );
  }

  return <PlocksProvider {...providerProps}>{tree}</PlocksProvider>;
}

/**
 * A wrapper component for a Testing Library `wrapper` option (or `renderHook`)
 * with the given options baked in.
 *
 * ```tsx
 * const { result } = renderHook(() => useTheme(), { wrapper: createPlocksWrapper({ colorScheme: 'dark' }) });
 * ```
 */
export function createPlocksWrapper(options: PlocksTestProviderOptions = {}) {
  function PlocksTestWrapper({ children }: { children?: React.ReactNode }) {
    return <PlocksTestProvider {...options}>{children}</PlocksTestProvider>;
  }
  return PlocksTestWrapper;
}
