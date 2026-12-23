import React from 'react';
import { render } from '@testing-library/react-native';
import type { RenderOptions, RenderResult } from '@testing-library/react-native';

import { PlocksTestProvider } from '../shared/provider';
import { sharedDirection } from '../shared/direction';
import type { PlocksTestProviderOptions } from '../shared/types';

/** Options of {@link renderWithPlocks}: the test conditions, then Testing Library's own. */
export interface RenderWithPlocksOptions extends PlocksTestProviderOptions {
  /** Passed to React Native Testing Library's `render` (`createNodeMock`, `unstable_validateStringsRenderedWithinText`, …). */
  renderOptions?: Omit<RenderOptions, 'wrapper'>;
}

/** What {@link renderWithPlocks} returns: Testing Library's result, and two helpers. */
export type RenderWithPlocksResult = Omit<RenderResult, 'rerender' | 'update'> & {
  /** Re-renders a new element inside the same providers. */
  rerender(ui: React.ReactElement): void;
  /** Alias of `rerender`. */
  update(ui: React.ReactElement): void;
  /** Re-renders the current element under another colour scheme. */
  setColorScheme(colorScheme: 'light' | 'dark' | 'auto'): void;
};

/**
 * Renders an element inside the plocks providers (theme, overlays, toasts,
 * dialogs, i18n, direction, reduced motion, safe area) with React Native
 * Testing Library. Defaults are chosen for a test: light scheme, left-to-right,
 * English, reduced motion on.
 *
 * ```tsx
 * renderWithPlocks(<Settings />, { colorScheme: 'dark', direction: 'rtl' });
 * fireEvent.press(screen.getByRole('button', { name: 'Save' }));
 * ```
 */
export function renderWithPlocks(ui: React.ReactElement, options: RenderWithPlocksOptions = {}): RenderWithPlocksResult {
  const { renderOptions, ...initial } = options;
  let providerOptions: PlocksTestProviderOptions = initial;
  let current = ui;
  const wrap = (element: React.ReactElement) => <PlocksTestProvider {...providerOptions}>{element}</PlocksTestProvider>;

  sharedDirection.set(providerOptions.direction ?? 'ltr');
  const result = render(wrap(ui), renderOptions);

  const rerender = (next: React.ReactElement) => {
    current = next;
    result.rerender(wrap(next));
  };
  return {
    ...result,
    rerender,
    update: rerender,
    setColorScheme(colorScheme) {
      providerOptions = { ...providerOptions, colorScheme };
      result.rerender(wrap(current));
    },
  };
}
