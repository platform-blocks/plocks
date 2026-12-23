import React from 'react';
import { useTheme } from '@plocks/ui';

import {
  createPlocksWrapper,
  fireEvent,
  queryToast,
  renderHook,
  renderWithPlocks,
  screen,
  setMediaQuery,
  settle,
} from '@plocks/test-utils/web';
import { HookDialog, PrimaryProbe, Probe, SaveToast } from '../__fixtures__/components';

const probe = () => screen.getByTestId('probe').textContent;

describe('renderWithPlocks (web)', () => {
  it('renders under test defaults: ltr, light, reduced motion, English', () => {
    renderWithPlocks(<Probe />);
    expect(probe()).toBe('ltr | light | still | en | Close');
    expect(document.documentElement.getAttribute('dir')).toBe('ltr');
  });

  it('renders the dark scheme and switches scheme without remounting', () => {
    const view = renderWithPlocks(<Probe />, { colorScheme: 'dark' });
    expect(probe()).toContain('| dark |');
    view.setColorScheme('light');
    expect(probe()).toContain('| light |');
  });

  it('follows the (forced) OS scheme with colorScheme: auto', () => {
    setMediaQuery('(prefers-color-scheme: dark)', true);
    renderWithPlocks(<Probe />, { colorScheme: 'auto' });
    expect(probe()).toContain('| dark |');
    setMediaQuery('(prefers-color-scheme: dark)', false);
    expect(probe()).toContain('| light |');
  });

  it('follows the (forced) OS reduced-motion setting with reducedMotion: system', () => {
    renderWithPlocks(<Probe />, { reducedMotion: 'system' });
    expect(probe()).toContain('| moving |');
    setMediaQuery('(prefers-reduced-motion: reduce)', true);
    expect(probe()).toContain('| still |');
  });

  it('renders right-to-left and marks the document', () => {
    renderWithPlocks(<Probe />, { direction: 'rtl' });
    expect(probe()).toMatch(/^rtl \|/);
    expect(document.documentElement.getAttribute('dir')).toBe('rtl');
  });

  it('does not leave the document right-to-left for the next test', () => {
    expect(document.documentElement.hasAttribute('dir')).toBe(false);
  });

  it('applies locale and messages, keeping built-in text for other keys', () => {
    renderWithPlocks(<Probe />, { locale: 'de', messages: { plocks: { close: 'Schließen' } } });
    expect(probe()).toBe('ltr | light | still | de | Schließen');
  });

  it('applies a custom theme and passes other provider props through', () => {
    const theme = { colors: { primary: Array.from({ length: 10 }, () => '#123456') } };
    renderWithPlocks(<PrimaryProbe />, { theme, providerProps: { haptics: false } });
    expect(screen.getByTestId('primary').textContent).toBe('#123456');
  });

  it('rerenders inside the same providers', () => {
    const view = renderWithPlocks(<Probe />, { colorScheme: 'dark' });
    view.rerender(<PrimaryProbe />);
    expect(screen.queryByTestId('probe')).toBeNull();
    expect(screen.getByTestId('primary')).toBeTruthy();
  });

  it('wraps the element in a custom wrapper inside the providers', () => {
    const Wrapper = ({ children }: { children: React.ReactNode }) => (
      <>
        <PrimaryProbe />
        {children}
      </>
    );
    renderWithPlocks(<Probe />, { wrapper: Wrapper });
    expect(screen.getByTestId('primary')).toBeTruthy();
    expect(screen.getByTestId('probe')).toBeTruthy();
  });

  it('mounts the toast and dialog providers by default', async () => {
    renderWithPlocks(
      <>
        <SaveToast />
        <HookDialog />
      </>
    );
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByRole('group', { name: 'Saved' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Ask' }));
    expect(await screen.findByText('Hook body')).toBeTruthy();
  });

  it('leaves the toast provider out with toasts: false', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    renderWithPlocks(<SaveToast />, { toasts: false });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await settle();
    expect(queryToast('Saved')).toBeNull();
    warn.mockRestore();
  });

  it('createPlocksWrapper serves renderHook', () => {
    const { result } = renderHook(() => useTheme(), { wrapper: createPlocksWrapper({ colorScheme: 'dark' }) });
    expect(result.current.colorScheme).toBe('dark');
  });
});
