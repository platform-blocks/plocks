import { dayKey } from '../dates';
import { normalizeEvents } from '../events';
import { formatViewTitle, getViewRange, shiftDate } from '../navigation';
import { countEventsByDay, getYearColumns, getYearMonths, getYearRange } from '../year';

const d = (month: number, day: number, hours = 0, minutes = 0) => new Date(2026, month - 1, day, hours, minutes);

describe('countEventsByDay', () => {
  const range = getYearRange(d(6, 15));

  it('counts every day an event touches', () => {
    const events = normalizeEvents([
      { id: 1, title: 'a', start: d(3, 3, 14), end: d(3, 3, 15) },
      { id: 2, title: 'b', start: d(3, 3, 9), end: d(3, 3, 10) },
      { id: 3, title: 'trip', start: d(3, 5), end: d(3, 7), allDay: true },
      { id: 4, title: 'night', start: d(3, 9, 22), end: d(3, 10, 2) },
      { id: 5, title: 'to midnight', start: d(3, 12, 22), end: d(3, 13) },
    ]);
    const counts = countEventsByDay(events, range.start, range.end);
    expect(counts.get('2026-03-03')).toBe(2);
    expect([5, 6, 7].map((day) => counts.get(dayKey(d(3, day))))).toEqual([1, 1, 1]);
    expect(counts.get('2026-03-08')).toBeUndefined();
    expect(counts.get('2026-03-09')).toBe(1);
    expect(counts.get('2026-03-10')).toBe(1);
    // An event ending at midnight does not touch the next day.
    expect(counts.get('2026-03-12')).toBe(1);
    expect(counts.get('2026-03-13')).toBeUndefined();
    expect(counts.size).toBe(7);
  });

  it('clips events to the range', () => {
    const events = normalizeEvents([
      { id: 1, title: 'new year', start: new Date(2025, 11, 30), end: d(1, 2), allDay: true },
      { id: 2, title: 'next', start: d(12, 31, 23), end: new Date(2027, 0, 1, 3) },
      { id: 3, title: 'before', start: new Date(2025, 5, 1), end: new Date(2025, 5, 2) },
      { id: 4, title: 'after', start: new Date(2027, 0, 1), end: new Date(2027, 0, 1, 5) },
    ]);
    const counts = countEventsByDay(events, range.start, range.end);
    expect([...counts.keys()].sort()).toEqual(['2026-01-01', '2026-01-02', '2026-12-31']);
  });

  it('indexes thousands of events in one pass', () => {
    const many = normalizeEvents(
      Array.from({ length: 5000 }, (_, index) => ({
        id: index,
        title: `e${index}`,
        start: d(1, 1 + (index % 365), 9),
        end: d(1, 1 + (index % 365), 10),
      }))
    );
    const counts = countEventsByDay(many, range.start, range.end);
    expect(counts.size).toBe(365);
    let total = 0;
    counts.forEach((count) => (total += count));
    expect(total).toBe(5000);
  });
});

describe('getYearMonths', () => {
  it('holds every day of the year exactly once', () => {
    const months = getYearMonths(2026);
    expect(months).toHaveLength(12);
    const keys = months.flatMap((month) => month.weeks.flat().map(dayKey));
    expect(keys).toHaveLength(365);
    expect(new Set(keys).size).toBe(365);
    expect(getYearMonths(2028).flatMap((month) => month.weeks.flat())).toHaveLength(366);
  });

  it('offsets the first row by the weekday of the first, for the first day of the week', () => {
    // March 1, 2026 is a Sunday; April 1 a Wednesday.
    const sunday = getYearMonths(2026, { firstDayOfWeek: 0 });
    expect(sunday[2].offsets[0]).toBe(0);
    expect(sunday[3].offsets[0]).toBe(3);
    expect(sunday[3].weeks[0].map((day) => day.getDate())).toEqual([1, 2, 3, 4]);
    const monday = getYearMonths(2026, { firstDayOfWeek: 1 });
    expect(monday[2].offsets[0]).toBe(6);
    expect(monday[2].weeks[0].map((day) => day.getDate())).toEqual([1]);
    expect(monday[3].offsets[0]).toBe(2);
    // Later rows start in the first column.
    expect(monday[3].offsets.slice(1).every((offset) => offset === 0)).toBe(true);
  });

  it('drops weekend days and the rows they leave empty', () => {
    const months = getYearMonths(2026, { firstDayOfWeek: 1, withWeekendDays: false });
    // March 1 is a Sunday: its row disappears.
    expect(months[2].weeks[0].map((day) => day.getDate())).toEqual([2, 3, 4, 5, 6]);
    expect(months.flatMap((month) => month.weeks.flat()).every((day) => day.getDay() !== 0 && day.getDay() !== 6)).toBe(true);
    // August 1 is a Saturday, the 3rd the first shown day.
    expect(months[7].weeks[0][0].getDate()).toBe(3);
    expect(months[7].offsets[0]).toBe(0);
  });
});

describe('getYearColumns', () => {
  it('uses as many of 4, 3, 2, 1 columns as fit', () => {
    expect(getYearColumns(0)).toBe(1);
    expect(getYearColumns(320)).toBe(1);
    expect(getYearColumns(455)).toBe(1);
    expect(getYearColumns(456)).toBe(2);
    expect(getYearColumns(691)).toBe(2);
    expect(getYearColumns(692)).toBe(3);
    expect(getYearColumns(928)).toBe(4);
    expect(getYearColumns(4000)).toBe(4);
    expect(getYearColumns(4000, { maxColumns: 3 })).toBe(3);
    expect(getYearColumns(600, { monthMinWidth: 150, gap: 0 })).toBe(4);
  });
});

describe('navigation of the year and resource views', () => {
  it('pages by year', () => {
    expect(shiftDate(d(3, 3), 'year', 1)).toEqual(new Date(2027, 2, 3));
    expect(shiftDate(new Date(2028, 1, 29), 'year', -1)).toEqual(new Date(2027, 1, 28));
    expect(getViewRange(d(3, 3), 'year')).toEqual({ start: d(1, 1), end: new Date(2027, 0, 1) });
    expect(formatViewTitle(d(3, 3), 'year', 'en-US')).toBe('2026');
  });

  it('pages the resource views like the day or week they show', () => {
    expect(shiftDate(d(3, 3), 'resource-day', 1)).toEqual(d(3, 4));
    expect(shiftDate(d(3, 6), 'resource-day', 1, { withWeekendDays: false })).toEqual(d(3, 9));
    expect(formatViewTitle(d(3, 3), 'resource-day', 'en-US')).toBe('Tuesday, March 3, 2026');
    expect(shiftDate(d(3, 3), 'resource-timeline', -1)).toEqual(d(3, 2));
    expect(shiftDate(d(3, 3), 'resource-timeline', 1, { timelineRange: 'week' })).toEqual(d(3, 10));
    expect(formatViewTitle(d(3, 3), 'resource-timeline', 'en-US', { timelineRange: 'week' })).toBe('Mar 1 – Mar 7, 2026');
    expect(getViewRange(d(3, 3), 'resource-timeline', { timelineRange: 'week', firstDayOfWeek: 1 })).toEqual({
      start: d(3, 2),
      end: d(3, 9),
    });
  });
});
