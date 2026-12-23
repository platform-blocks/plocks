import React from 'react';
import { Text as RNText } from 'react-native';
import { act, render } from '@testing-library/react-native';

import { I18nProvider } from '../../../core/i18n/I18nContext';
import { Skeleton } from '../../Skeleton';
import { describeCountdown, formatCountdown } from '../formatCountdown';
import { Stat } from '../Stat';

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

describe('formatCountdown', () => {
  it('pads doubled tokens and keeps literals', () => {
    const ms = DAY + 2 * HOUR + 3 * MINUTE + 4 * SECOND;
    expect(formatCountdown(ms, 'dd:hh:mm:ss')).toBe('01:02:03:04');
    expect(formatCountdown(ms, 'd h m s')).toBe('1 2 3 4');
    expect(formatCountdown(ms, 'd / hh.mm')).toBe('1 / 02.03');
  });

  it('lets the largest unit absorb the ones left out', () => {
    expect(formatCountdown(25 * HOUR, 'hh:mm:ss')).toBe('25:00:00');
    expect(formatCountdown(90 * MINUTE + 5 * SECOND, 'mm:ss')).toBe('90:05');
    expect(formatCountdown(2 * MINUTE, 's')).toBe('120');
  });

  it('treats negative and non-finite input as zero', () => {
    expect(formatCountdown(-5, 'mm:ss')).toBe('00:00');
    expect(formatCountdown(NaN, 'mm:ss')).toBe('00:00');
  });
});

describe('describeCountdown', () => {
  it('describes the time to the minute', () => {
    expect(describeCountdown(2 * DAY + HOUR + 5 * MINUTE + 59 * SECOND)).toBe('2 days, 1 hour, 5 minutes');
    expect(describeCountdown(MINUTE)).toBe('1 minute');
    expect(describeCountdown(59 * SECOND)).toBe('less than a minute');
  });
});

describe('Stat.Countdown', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-01-01T00:00:00.000Z'));
  });
  afterEach(() => jest.useRealTimers());

  it('counts down to targetDate once per second', () => {
    const api = render(<Stat.Countdown label="Launch in" targetDate={Date.now() + DAY + 2 * HOUR + 3 * MINUTE + 4 * SECOND} />);
    expect(api.getByText('Launch in')).toBeTruthy();
    expect(api.getByText('01:02:03:04')).toBeTruthy();
    act(() => jest.advanceTimersByTime(SECOND));
    expect(api.getByText('01:02:03:03')).toBeTruthy();
    act(() => jest.advanceTimersByTime(4 * SECOND));
    expect(api.getByText('01:02:02:59')).toBeTruthy();
  });

  it('counts through a duration with a custom format', () => {
    const api = render(<Stat.Countdown duration={90 * SECOND} format="mm:ss" />);
    expect(api.getByText('01:30')).toBeTruthy();
    act(() => jest.advanceTimersByTime(31 * SECOND));
    expect(api.getByText('00:59')).toBeTruthy();
  });

  it('waits when autoStart is off', () => {
    const api = render(<Stat.Countdown duration={10 * SECOND} format="ss" autoStart={false} />);
    act(() => jest.advanceTimersByTime(5 * SECOND));
    expect(api.getByText('10')).toBeTruthy();
  });

  it('calls onComplete once and shows completedLabel', () => {
    const onComplete = jest.fn();
    const api = render(<Stat.Countdown label="Launch in" duration={2 * SECOND} format="ss" onComplete={onComplete} completedLabel="Live" />);
    act(() => jest.advanceTimersByTime(1999));
    expect(onComplete).not.toHaveBeenCalled();
    expect(api.queryByText('Live')).toBeNull();
    act(() => jest.advanceTimersByTime(1));
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(api.getByText('Live')).toBeTruthy();
    expect(api.getByLabelText('Launch in: Live')).toBeTruthy();
    act(() => jest.advanceTimersByTime(10 * SECOND));
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('shows the zeroed time at the end without completedLabel, and renders a node completedLabel', () => {
    const zero = render(<Stat.Countdown duration={SECOND} format="mm:ss" />);
    act(() => jest.advanceTimersByTime(SECOND));
    expect(zero.getByText('00:00')).toBeTruthy();

    const node = render(<Stat.Countdown duration={SECOND} completedLabel={<RNText>DONE</RNText>} />);
    act(() => jest.advanceTimersByTime(SECOND));
    expect(node.getByText('DONE')).toBeTruthy();
  });

  it('uses tabular numerals for the time', () => {
    const api = render(<Stat.Countdown duration={5 * SECOND} format="ss" />);
    const style = Object.assign({}, ...[api.getByText('05').props.style].flat(Infinity).filter(Boolean));
    expect(style.fontVariant).toEqual(['tabular-nums']);
  });

  it('updates the announced label once per minute, not every tick', () => {
    const getAccessibilityLabel = jest.fn(({ minutes }: { minutes: number }) => `${minutes} min`);
    const api = render(
      <Stat.Countdown label="Sale ends in" duration={2 * MINUTE + 30 * SECOND} format="mm:ss" getAccessibilityLabel={getAccessibilityLabel} />
    );
    expect(api.getByLabelText('Sale ends in: 2 min')).toBeTruthy();
    const calls = getAccessibilityLabel.mock.calls.length;
    act(() => jest.advanceTimersByTime(29 * SECOND));
    expect(api.getByText('02:01')).toBeTruthy();
    expect(api.getByLabelText('Sale ends in: 2 min')).toBeTruthy();
    expect(getAccessibilityLabel.mock.calls.length).toBe(calls);
    act(() => jest.advanceTimersByTime(2 * SECOND));
    expect(api.getByLabelText('Sale ends in: 1 min')).toBeTruthy();
  });

  it('announces a default phrase and accepts accessibilityLabel', () => {
    const api = render(<Stat.Countdown label="Launch in" duration={DAY + 3 * HOUR} />);
    expect(api.getByLabelText('Launch in: 1 day, 3 hours')).toBeTruthy();
    const custom = render(<Stat.Countdown label="Launch in" duration={DAY} accessibilityLabel="Launch countdown" />);
    expect(custom.getByLabelText('Launch countdown')).toBeTruthy();
  });

  it('names the end when there is no completedLabel', () => {
    const api = render(<Stat.Countdown label="Launch in" duration={SECOND} format="mm:ss" />);
    act(() => jest.advanceTimersByTime(SECOND));
    expect(api.getByText('00:00')).toBeTruthy();
    expect(api.getByLabelText('Launch in: time is up')).toBeTruthy();
  });

  it('translates the announced phrase: units with plural forms, the joiner and the end', () => {
    const de = {
      'plocks.countdown_days_one': '{{count}} Tag',
      'plocks.countdown_days_other': '{{count}} Tage',
      'plocks.countdown_hours_one': '{{count}} Stunde',
      'plocks.countdown_hours_other': '{{count}} Stunden',
      'plocks.countdown_minutes_one': '{{count}} Minute',
      'plocks.countdown_minutes_other': '{{count}} Minuten',
      'plocks.countdown_separator': ' und ',
      'plocks.countdown_less_than_minute': 'weniger als eine Minute',
      'plocks.countdown_labelled': '{{label}} – {{time}}',
      'plocks.countdown_complete': 'abgelaufen',
    };
    const api = render(
      <I18nProvider initial={{ locale: 'de', resources: { de: { translation: de } } }}>
        <Stat.Countdown label="Start in" duration={DAY + 2 * HOUR + MINUTE + SECOND} />
      </I18nProvider>
    );
    expect(api.getByLabelText('Start in – 1 Tag und 2 Stunden und 1 Minute')).toBeTruthy();
    act(() => jest.advanceTimersByTime(DAY + 2 * HOUR + 30 * SECOND));
    expect(api.getByLabelText('Start in – weniger als eine Minute')).toBeTruthy();
    act(() => jest.advanceTimersByTime(MINUTE));
    expect(api.getByLabelText('Start in – abgelaufen')).toBeTruthy();
  });

  it('follows the size, and the loading state, of the surrounding Stat', () => {
    const fontSizeOf = (size: 'sm' | 'lg') => {
      const api = render(<Stat size={size}><Stat.Countdown duration={5 * SECOND} format="ss" /></Stat>);
      return Object.assign({}, ...[api.getByText('05').props.style].flat(Infinity).filter(Boolean)).fontSize as number;
    };
    expect(fontSizeOf('sm')).toBeLessThan(fontSizeOf('lg'));

    const loading = render(<Stat loading><Stat.Countdown label="Launch in" duration={5 * SECOND} /></Stat>);
    expect(loading.UNSAFE_getAllByType(Skeleton)).toHaveLength(2);
    expect(loading.queryByText('Launch in')).toBeNull();
  });

  it('stops its timer on unmount', () => {
    const api = render(<Stat.Countdown duration={10 * SECOND} />);
    api.unmount();
    expect(jest.getTimerCount()).toBe(0);
  });
});
