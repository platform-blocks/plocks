import React from 'react';
import { renderHook } from '@testing-library/react-native';
import { useTheme } from '@plocks/ui';

import { createPlocksWrapper, fireEvent, queryToast, renderWithPlocks, screen, settle } from '@plocks/test-utils/native';
import { HookDialog, PrimaryProbe, Probe, SaveToast } from '../__fixtures__/components';

const probe = () => screen.getByTestId('probe').props.children as string;

describe('renderWithPlocks (native)', () => {
  it('renders under test defaults: ltr, light, reduced motion, English', () => {
    renderWithPlocks(<Probe />);
    expect(probe()).toBe('ltr | light | still | en | Close');
  });

  it('renders the dark scheme and switches scheme without remounting', () => {
    const view = renderWithPlocks(<Probe />, { colorScheme: 'dark' });
    expect(probe()).toContain('| dark |');
    view.setColorScheme('light');
    expect(probe()).toContain('| light |');
  });

  it('renders right-to-left', () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    renderWithPlocks(<Probe />, { direction: 'rtl' });
    expect(probe()).toMatch(/^rtl \|/);
    warn.mockRestore();
  });

  it('applies locale and messages, keeping built-in text for other keys', () => {
    renderWithPlocks(<Probe />, { locale: 'de', messages: { plocks: { close: 'Schließen' } } });
    expect(probe()).toBe('ltr | light | still | de | Schließen');
  });

  it('lets animations run when reducedMotion is false', () => {
    renderWithPlocks(<Probe />, { reducedMotion: false });
    expect(probe()).toContain('| moving |');
  });

  it('applies a custom theme and passes other provider props through', () => {
    const theme = { colors: { primary: Array.from({ length: 10 }, () => '#123456') } };
    renderWithPlocks(<PrimaryProbe />, { theme, providerProps: { haptics: false } });
    expect(screen.getByTestId('primary').props.children).toBe('#123456');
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
    fireEvent.press(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('Saved')).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Ask' }));
    expect(await screen.findByText('Hook body')).toBeTruthy();
  });

  it('leaves the toast provider out with toasts: false', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    renderWithPlocks(<SaveToast />, { toasts: false });
    fireEvent.press(screen.getByRole('button', { name: 'Save' }));
    await settle();
    expect(queryToast('Saved')).toBeNull();
    warn.mockRestore();
  });

  it('createPlocksWrapper serves renderHook', () => {
    const { result } = renderHook(() => useTheme(), { wrapper: createPlocksWrapper({ colorScheme: 'dark' }) });
    expect(result.current.colorScheme).toBe('dark');
  });
});
