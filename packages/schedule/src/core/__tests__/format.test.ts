import { normalizeEvent } from '../events';
import { formatEventLabel, formatEventTime, formatSlotTime, formatTimeRange } from '../format';
import { DEFAULT_SCHEDULE_LABELS as labels } from '../labels';
import { formatViewTitle, getViewRange, shiftDate } from '../navigation';

const d = (day: number, hours = 0, minutes = 0) => new Date(2026, 2, day, hours, minutes);
const norm = (start: Date, end: Date, allDay = false) =>
  normalizeEvent({ id: 1, title: 'Review', start, end, allDay })!;

describe('event labels', () => {
  it('reads title, date and time range', () => {
    expect(formatEventLabel(norm(d(3, 14), d(3, 15)), 'en-US', labels)).toBe('Review, Tuesday, March 3, 2:00 to 3:00 PM');
    expect(formatEventLabel(norm(d(3, 14), d(3, 15)), 'en-GB', labels)).toBe('Review, Tuesday 3 March, 14:00 to 15:00');
  });

  it('keeps both day periods when they differ', () => {
    expect(formatTimeRange(d(3, 11), d(3, 13, 30), 'en-US', labels)).toBe('11:00 AM to 1:30 PM');
  });

  it('describes all-day and multi-day events', () => {
    expect(formatEventLabel(norm(d(3), d(3), true), 'en-US', labels)).toBe('Review, Tuesday, March 3, All day');
    expect(formatEventLabel(norm(d(3), d(5), true), 'en-US', labels)).toBe(
      'Review, Tuesday, March 3 to Thursday, March 5, All day'
    );
    expect(formatEventLabel(norm(d(3, 22), d(4, 2)), 'en-US', labels)).toBe(
      'Review, Tuesday, March 3 10:00 PM to Wednesday, March 4 2:00 AM'
    );
    expect(formatEventTime(norm(d(3, 22), d(4, 2)), 'en-US', labels)).toBe('Mar 3 10:00 PM to Mar 4 2:00 AM');
  });

  it('uses custom range wording', () => {
    const custom = { ...labels, timeRange: (start: string, end: string) => `${start} – ${end}`, allDay: 'Ganztägig' };
    expect(formatEventTime(norm(d(3, 9), d(3, 10)), 'en-US', custom)).toBe('9:00 – 10:00 AM');
    expect(formatEventTime(norm(d(3), d(3), true), 'en-US', custom)).toBe('Ganztägig');
  });

  it('labels slots by locale', () => {
    expect(formatSlotTime(d(3, 14), 'en-US')).toBe('2 PM');
    expect(formatSlotTime(d(3, 14, 30), 'en-US')).toBe('2:30 PM');
    expect(formatSlotTime(d(3, 14), 'en-GB')).toBe('14:00');
  });
});

describe('navigation', () => {
  it('shifts by one period of the view', () => {
    expect(shiftDate(d(3), 'day', 1)).toEqual(d(4));
    expect(shiftDate(d(3), 'week', -1)).toEqual(new Date(2026, 1, 24));
    expect(shiftDate(new Date(2026, 0, 31), 'month', 1)).toEqual(new Date(2026, 1, 28));
    expect(shiftDate(d(3), 'agenda', 1, { agendaDays: 7 })).toEqual(d(10));
    // Friday → Monday when the weekend is hidden.
    expect(shiftDate(d(6), 'day', 1, { withWeekendDays: false })).toEqual(d(9));
  });

  it('reports the range a view covers', () => {
    expect(getViewRange(d(3, 15), 'day')).toEqual({ start: d(3), end: d(4) });
    expect(getViewRange(d(3), 'week', { firstDayOfWeek: 1 })).toEqual({ start: d(2), end: d(9) });
    expect(getViewRange(d(3), 'week', { withWeekendDays: false })).toEqual({ start: d(2), end: d(7) });
    expect(getViewRange(d(3), 'month')).toEqual({ start: d(1), end: new Date(2026, 3, 1) });
    expect(getViewRange(d(3, 9), 'agenda', { agendaDays: 14 })).toEqual({ start: d(3), end: d(17) });
  });

  it('titles each view', () => {
    expect(formatViewTitle(d(3), 'month', 'en-US')).toBe('March 2026');
    expect(formatViewTitle(d(3), 'day', 'en-US')).toBe('Tuesday, March 3, 2026');
    expect(formatViewTitle(d(3), 'week', 'en-US')).toBe('Mar 1 – Mar 7, 2026');
  });
});
