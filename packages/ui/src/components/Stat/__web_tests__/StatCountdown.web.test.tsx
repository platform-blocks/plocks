import React from 'react';
import { act, render as rtlRender, screen } from '@testing-library/react';

import { PlocksProvider } from '../../../core/theme/PlocksProvider';
import { Stat } from '../Stat';

const render = (ui: React.ReactElement) => rtlRender(<PlocksProvider>{ui}</PlocksProvider>);

/** The text assistive technology gets: everything outside aria-hidden subtrees. */
function accessibleText(element: HTMLElement): string {
  const copy = element.cloneNode(true) as HTMLElement;
  copy.querySelectorAll('[aria-hidden="true"]').forEach((node) => node.remove());
  return copy.textContent ?? '';
}

describe('Stat.Countdown (react-native-web DOM)', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-01-01T00:00:00.000Z'));
  });
  afterEach(() => jest.useRealTimers());

  it('is a timer whose visible digits tick while the announced text stays put', () => {
    render(<Stat.Countdown testID="countdown" label="Launch in" duration={2 * 60_000 + 30_000} format="mm:ss" />);
    const root = screen.getByTestId('countdown');
    expect(root.getAttribute('role')).toBe('timer');
    expect(accessibleText(root)).toBe('Launch in: 2 minutes');
    expect(screen.getByText('02:30')).toBeTruthy();

    act(() => { jest.advanceTimersByTime(10_000); });
    expect(screen.getByText('02:20')).toBeTruthy();
    expect(accessibleText(root)).toBe('Launch in: 2 minutes');

    act(() => { jest.advanceTimersByTime(25_000); });
    expect(accessibleText(root)).toBe('Launch in: 1 minute');
  });

  it('shows completedLabel at zero', () => {
    render(<Stat.Countdown testID="countdown" label="Launch in" duration={1000} format="ss" completedLabel="Live" />);
    expect(screen.getByTestId('countdown-value').textContent).toBe('01');
    act(() => { jest.advanceTimersByTime(1000); });
    expect(screen.getByText('Live')).toBeTruthy();
    expect(accessibleText(screen.getByTestId('countdown'))).toBe('Launch in: Live');
  });
});
