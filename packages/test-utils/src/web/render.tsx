import React from 'react';
import { render } from '@testing-library/react';
import type { RenderOptions, RenderResult } from '@testing-library/react';

import { sharedDirection } from '../shared/direction';
import { PlocksTestProvider } from '../shared/provider';
import type { PlocksTestProviderOptions } from '../shared/types';

/** Options of {@link renderWithPlocks}: the test conditions, then Testing Library's own. */
export interface RenderWithPlocksOptions extends PlocksTestProviderOptions {
  /** Passed to Testing Library's `render` (`container`, `baseElement`, `hydrate`, …). */
  renderOptions?: Omit<RenderOptions, 'wrapper' | 'queries'>;
}

/** What {@link renderWithPlocks} returns: Testing Library's result, and a helper. */
export type RenderWithPlocksResult = Omit<RenderResult, 'rerender'> & {
  /** Re-renders a new element inside the same providers. */
  rerender(ui: React.ReactElement): void;
  /** Re-renders the current element under another colour scheme. */
  setColorScheme(colorScheme: 'light' | 'dark' | 'auto'): void;
};

/**
 * Renders an element through react-native-web inside the plocks providers
 * (theme, overlays, toasts, dialogs, i18n, direction, reduced motion) with
 * Testing Library. Defaults are chosen for a test: light scheme,
 * left-to-right, English, reduced motion on.
 *
 * ```tsx
 * renderWithPlocks(<Settings />, { colorScheme: 'dark', direction: 'rtl' });
 * fireEvent.click(screen.getByRole('button', { name: 'Save' }));
 * ```
 */
export function renderWithPlocks(ui: React.ReactElement, options: RenderWithPlocksOptions = {}): RenderWithPlocksResult {
  const { renderOptions, ...initial } = options;
  let providerOptions: PlocksTestProviderOptions = initial;
  let current = ui;
  const wrap = (element: React.ReactElement) => <PlocksTestProvider {...providerOptions}>{element}</PlocksTestProvider>;

  sharedDirection.set(providerOptions.direction ?? 'ltr');
  const result = render(wrap(ui), renderOptions);

  return {
    ...result,
    rerender(next) {
      current = next;
      result.rerender(wrap(next));
    },
    setColorScheme(colorScheme) {
      providerOptions = { ...providerOptions, colorScheme };
      result.rerender(wrap(current));
    },
  };
}
