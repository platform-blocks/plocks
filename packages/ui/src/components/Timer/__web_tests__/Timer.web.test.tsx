import React from 'react';
import { act, fireEvent, render as rtlRender, screen } from '@testing-library/react';

import { clearAnnouncer } from '../../../core/accessibility/announce';
import { PlocksProvider } from '../../../core/theme/PlocksProvider';
import { Timer } from '../Timer';

const render = (ui: React.ReactElement) => rtlRender(<PlocksProvider>{ui}</PlocksProvider>);
const advance = (ms: number) => act(() => { jest.advanceTimersByTime(ms); });

describe('Timer (react-native-web DOM)', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-01-01T00:00:00.000Z'));
  });
  afterEach(() => {
    clearAnnouncer();
    jest.useRealTimers();
  });

  it('is a silent timer whose label carries the time', () => {
    render(<Timer countdown startMs={90_000} autoStart />);
    const timer = screen.getByRole('timer');
    expect(timer.textContent).toBe('01:30');
    expect(timer.getAttribute('aria-live')).toBe('off');
    expect(timer.getAttribute('aria-label')).toBe('1 minute 30 seconds remaining');

    advance(1000);
    expect(timer.textContent).toBe('01:29');
    expect(timer.getAttribute('aria-label')).toBe('1 minute 29 seconds remaining');
  });

  it('announces completion once through the live region', () => {
    render(<Timer countdown startMs={2000} autoStart />);
    advance(1500);
    const region = () => document.querySelector('[data-plocks-announcer] [aria-live="polite"]');
    expect(region()?.textContent ?? '').toBe('');
    advance(500);
    // The announcer clears the region, then writes on a later task.
    advance(100);
    expect(region()?.textContent).toBe('Timer complete');
  });

  it('runs from its controls, which disable when they do not apply', () => {
    render(
      <Timer>
        <Timer.Segment type="seconds" testID="seconds" />
        <Timer.Control action="toggle" testID="toggle" />
        <Timer.Control action="reset" testID="reset" />
      </Timer>
    );
    const reset = screen.getByTestId('reset');
    expect(reset.getAttribute('aria-disabled')).toBe('true');

    fireEvent.click(screen.getByTestId('toggle'));
    advance(2000);
    expect(screen.getByTestId('seconds').textContent).toBe('02');
    expect(screen.getByTestId('toggle').textContent).toBe('Pause');
    expect(screen.getByTestId('reset').getAttribute('aria-disabled')).not.toBe('true');

    fireEvent.click(screen.getByTestId('reset'));
    expect(screen.getByTestId('seconds').textContent).toBe('00');
  });
});
