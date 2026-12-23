import React from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, Text as RNText } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { useTimer } from '../../../hooks/useTimer';
import type { UseTimerReturn } from '../../../hooks/useTimer';
import { Timer, useTimerContext } from '../Timer';
import { formatTimerLabel, resolveTimerFormat } from '../formatTimer';

const HOUR = 3_600_000;

/** The readout as one string: the text of every Text under the root, in order. */
function readout(testID = 'timer'): string {
  return screen.getByTestId(testID).findAllByType(RNText).map((node) => node.props.children).join('');
}

const advance = (ms: number) => act(() => { jest.advanceTimersByTime(ms); });

describe('formatTimerLabel', () => {
  it('reads the time to the second and skips empty units', () => {
    expect(formatTimerLabel(90_000, true)).toBe('1 minute 30 seconds remaining');
    expect(formatTimerLabel(HOUR + 2000, false)).toBe('1 hour 2 seconds elapsed');
    expect(formatTimerLabel(120_000, true)).toBe('2 minutes remaining');
    expect(formatTimerLabel(0, true)).toBe('0 seconds remaining');
  });
});

describe('resolveTimerFormat', () => {
  it('switches auto to hours at one hour', () => {
    expect(resolveTimerFormat('auto', HOUR - 1)).toBe('mm:ss');
    expect(resolveTimerFormat('auto', HOUR)).toBe('hh:mm:ss');
    expect(resolveTimerFormat('mm:ss.cs', HOUR)).toBe('mm:ss.cs');
  });
});

describe('Timer', () => {
  let announceSpy: jest.SpyInstance;

  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-01-01T00:00:00.000Z'));
    announceSpy = jest.spyOn(AccessibilityInfo, 'announceForAccessibility').mockImplementation(() => {});
    announceSpy.mockClear();
    if (typeof AccessibilityInfo.announceForAccessibilityWithOptions === 'function') {
      jest.spyOn(AccessibilityInfo, 'announceForAccessibilityWithOptions')
        .mockImplementation((message: string) => AccessibilityInfo.announceForAccessibility(message));
    }
  });
  afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  describe('readout', () => {
    it('shows MM:SS and counts down', () => {
      render(<Timer testID="timer" countdown startMs={90_000} autoStart />);
      expect(readout()).toBe('01:30');
      advance(1000);
      expect(readout()).toBe('01:29');
      advance(30_000);
      expect(readout()).toBe('00:59');
    });

    it('stays idle without autoStart', () => {
      render(<Timer testID="timer" countdown startMs={90_000} />);
      advance(5000);
      expect(readout()).toBe('01:30');
    });

    it('shows HH:MM:SS for a countdown of an hour or more, and keeps it below the hour', () => {
      render(<Timer testID="timer" countdown startMs={HOUR + 1000} autoStart />);
      expect(readout()).toBe('01:00:01');
      advance(2000);
      expect(readout()).toBe('00:59:59');
    });

    it('grows a stopwatch into HH:MM:SS when it passes an hour', () => {
      render(<Timer testID="timer" startMs={HOUR - 1000} autoStart />);
      expect(readout()).toBe('59:59');
      advance(1000);
      expect(readout()).toBe('01:00:00');
    });

    it('honours an explicit format', () => {
      const { rerender } = render(<Timer testID="timer" startMs={61_000} format="hh:mm:ss" />);
      expect(readout()).toBe('00:01:01');
      // Without an hours segment the minutes carry the hours.
      rerender(<Timer testID="timer" startMs={61_000} format="mm:ss" />);
      expect(readout()).toBe('01:01');
    });

    it('carries hours into minutes for mm:ss', () => {
      render(<Timer testID="timer" countdown startMs={HOUR + 30 * 60_000} format="mm:ss" />);
      expect(readout()).toBe('90:00');
    });

    it('shows centiseconds with mm:ss.cs', () => {
      render(<Timer testID="timer" interval={10} format="mm:ss.cs" autoStart />);
      expect(readout()).toBe('00:00.00');
      advance(1230);
      expect(readout()).toBe('00:01.23');
    });

    it('uses tabular figures and passes typography to the glyphs', () => {
      render(<Timer testID="timer" startMs={1000} fw="700" ff="monospace" />);
      screen.getByTestId('timer').findAllByType(RNText).forEach((node) => {
        expect(StyleSheet.flatten(node.props.style)).toMatchObject({
          fontVariant: ['tabular-nums'],
          fontWeight: '700',
          fontFamily: 'monospace',
        });
      });
    });

    it('keeps the same digits when animated through RollingNumber', () => {
      render(<Timer testID="timer" countdown startMs={90_000} animate />);
      expect(screen.getAllByLabelText('01')).toHaveLength(1);
      expect(screen.getAllByLabelText('30')).toHaveLength(1);
    });
  });

  describe('accessibility', () => {
    it('is a timer labelled with the time, without a live region', () => {
      render(<Timer testID="timer" countdown startMs={90_000} autoStart />);
      const root = screen.getByTestId('timer');
      expect(root.props.role).toBe('timer');
      expect(root.props.accessibilityRole).toBe('timer');
      expect(root.props['aria-label']).toBe('1 minute 30 seconds remaining');
      expect(root.props.accessibilityLiveRegion).toBe('none');
      advance(1000);
      expect(screen.getByTestId('timer').props['aria-label']).toBe('1 minute 29 seconds remaining');
    });

    it('labels a stopwatch as elapsed and accepts a custom label', () => {
      const { rerender } = render(<Timer testID="timer" startMs={5000} />);
      expect(screen.getByTestId('timer').props['aria-label']).toBe('5 seconds elapsed');
      rerender(<Timer testID="timer" startMs={5000} accessibilityLabel={(timer) => `Rest ${timer.seconds}s`} />);
      expect(screen.getByTestId('timer').props['aria-label']).toBe('Rest 5s');
    });

    it('announces completion once and never the ticks', () => {
      render(<Timer countdown startMs={3000} autoStart completeLabel="Rest over" />);
      advance(2999);
      expect(announceSpy).not.toHaveBeenCalled();
      advance(1);
      expect(announceSpy).toHaveBeenCalledTimes(1);
      expect(announceSpy).toHaveBeenCalledWith('Rest over');
      advance(10_000);
      expect(announceSpy).toHaveBeenCalledTimes(1);
    });
  });

  it('calls onComplete once when a countdown ends', () => {
    const onComplete = jest.fn();
    render(<Timer testID="timer" countdown startMs={2000} autoStart onComplete={onComplete} />);
    advance(1999);
    expect(onComplete).not.toHaveBeenCalled();
    advance(1);
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(readout()).toBe('00:00');
    advance(5000);
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  describe('compound parts', () => {
    it('renders segments with padding and custom separators', () => {
      render(
        <Timer testID="timer" startMs={HOUR * 2 + 3 * 60_000 + 4567}>
          <Timer.Segment type="hours" pad={1} />
          <Timer.Separator>h </Timer.Separator>
          <Timer.Segment type="minutes" />
          <Timer.Separator />
          <Timer.Segment type="seconds" />
          <Timer.Separator>.</Timer.Separator>
          <Timer.Segment type="milliseconds" />
          <Timer.Separator>/</Timer.Separator>
          <Timer.Segment type="centiseconds" />
        </Timer>
      );
      expect(readout()).toBe('2h 03:04.567/56');
    });

    it('throws outside a Timer', () => {
      const error = jest.spyOn(console, 'error').mockImplementation(() => {});
      expect(() => render(<Timer.Segment type="seconds" />)).toThrow(/inside <Timer>/);
      error.mockRestore();
    });

    it('exposes the timer through useTimerContext', () => {
      let seen: ReturnType<typeof useTimerContext> | undefined;
      const Probe = () => {
        seen = useTimerContext();
        return null;
      };
      render(<Timer countdown startMs={90_000}><Probe /></Timer>);
      expect(seen).toMatchObject({ countdown: true, duration: 90_000, remaining: 90_000, status: 'idle' });
    });
  });

  describe('controls', () => {
    const renderControls = () => render(
      <Timer testID="timer" countdown startMs={3000}>
        <Timer.Segment type="seconds" testID="seconds" />
        <Timer.Control action="start" testID="start" />
        <Timer.Control action="pause" testID="pause" />
        <Timer.Control action="resume" testID="resume" />
        <Timer.Control action="restart" testID="restart" />
        <Timer.Control action="reset" testID="reset" />
        <Timer.Control action="toggle" testID="toggle" />
      </Timer>
    );
    const disabled = (testID: string) => Boolean(screen.getByTestId(testID).props['aria-disabled']
      ?? screen.getByTestId(testID).props.accessibilityState?.disabled);
    const states = () => ['start', 'pause', 'resume', 'restart', 'reset'].filter((id) => !disabled(id));
    const press = (testID: string) => fireEvent.press(screen.getByTestId(testID));

    it('enables only the actions that apply to the status', () => {
      renderControls();
      expect(states()).toEqual(['start', 'restart']);

      press('start');
      expect(states()).toEqual(['pause', 'restart', 'reset']);

      advance(1000);
      press('pause');
      expect(states()).toEqual(['start', 'resume', 'restart', 'reset']);
      advance(5000);
      expect(screen.getByTestId('seconds')).toHaveTextContent('02');

      press('resume');
      advance(1000);
      expect(screen.getByTestId('seconds')).toHaveTextContent('01');

      press('restart');
      expect(screen.getByTestId('seconds')).toHaveTextContent('03');
      expect(states()).toEqual(['pause', 'restart', 'reset']);

      press('reset');
      expect(states()).toEqual(['start', 'restart']);
      advance(5000);
      expect(screen.getByTestId('seconds')).toHaveTextContent('03');
    });

    it('re-enables start after completion', () => {
      renderControls();
      press('start');
      advance(3000);
      expect(states()).toEqual(['start', 'restart', 'reset']);
    });

    it('labels the default buttons, and toggle follows the status', () => {
      renderControls();
      expect(screen.getByTestId('reset')).toHaveTextContent('Reset');
      expect(screen.getByTestId('toggle')).toHaveTextContent('Start');
      press('toggle');
      expect(screen.getByTestId('toggle')).toHaveTextContent('Pause');
      press('toggle');
      expect(screen.getByTestId('toggle')).toHaveTextContent('Resume');
      expect(disabled('toggle')).toBe(false);
    });

    it('drives a custom pressable child and keeps its own onPress', () => {
      const onPress = jest.fn();
      render(
        <Timer testID="timer">
          <Timer.Segment type="seconds" testID="seconds" />
          <Timer.Control action="start">
            <Pressable testID="go" onPress={onPress}><RNText>Go</RNText></Pressable>
          </Timer.Control>
          <Timer.Control action="pause">
            <Pressable testID="hold"><RNText>Hold</RNText></Pressable>
          </Timer.Control>
        </Timer>
      );
      expect(screen.getByTestId('hold')).toBeDisabled();
      expect(screen.getByTestId('go')).toBeEnabled();

      fireEvent.press(screen.getByTestId('go'));
      expect(onPress).toHaveBeenCalledTimes(1);
      advance(2000);
      expect(screen.getByTestId('seconds')).toHaveTextContent('02');
      expect(screen.getByTestId('go')).toBeDisabled();
      expect(screen.getByTestId('hold')).toBeEnabled();
    });
  });

  describe('external timer', () => {
    it('renders and follows a timer owned by the parent', () => {
      const onComplete = jest.fn();
      let handle: UseTimerReturn | undefined;
      const Parent = () => {
        const timer = useTimer({ countdown: true, startMs: 3000 });
        handle = timer;
        return (
          <Timer testID="timer" timer={timer} autoStart onComplete={onComplete}>
            <Timer.Segment type="minutes" />
            <Timer.Separator />
            <Timer.Segment type="seconds" />
            <Timer.Control action="pause" testID="pause" />
          </Timer>
        );
      };
      render(<Parent />);

      // The component's own autoStart is ignored: the parent is in charge.
      advance(2000);
      expect(handle?.status).toBe('idle');
      expect(screen.getByTestId('timer').props['aria-label']).toBe('3 seconds remaining');

      act(() => handle?.start());
      advance(1000);
      expect(screen.getByTestId('timer').props['aria-label']).toBe('2 seconds remaining');

      // Controls inside act on the parent's timer.
      fireEvent.press(screen.getByTestId('pause'));
      expect(handle?.status).toBe('paused');

      act(() => handle?.resume());
      advance(2000);
      expect(handle?.status).toBe('completed');
      expect(onComplete).toHaveBeenCalledTimes(1);
      expect(announceSpy).toHaveBeenCalledTimes(1);
    });

    it('renders the default readout from an external stopwatch', () => {
      const Parent = () => {
        const timer = useTimer({ startMs: 65_000 });
        return <Timer testID="timer" timer={timer} />;
      };
      render(<Parent />);
      expect(readout()).toBe('01:05');
      expect(screen.getByTestId('timer').props['aria-label']).toBe('1 minute 5 seconds elapsed');
    });
  });
});
