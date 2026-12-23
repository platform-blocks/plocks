import {
  getEventsForDay,
  isAllDayLike,
  isMultiDay,
  normalizeEvent,
  normalizeEvents,
  splitEventByDay,
  splitEventByWeek,
} from '../events';
import type { ScheduleEvent } from '../types';

const d = (day: number, hours = 0, minutes = 0) => new Date(2026, 2, day, hours, minutes);
const event = (id: string, start: Date, end: Date, extra: Partial<ScheduleEvent> = {}): ScheduleEvent => ({
  id,
  title: id,
  start,
  end,
  ...extra,
});
const norm = (...args: Parameters<typeof event>) => normalizeEvent(event(...args))!;

describe('normalizeEvent', () => {
  it('parses every date input and keeps the source event', () => {
    const source = { id: 1, title: 'Standup', start: d(3, 9).toISOString(), end: d(3, 10).getTime(), color: 'success' };
    const result = normalizeEvent(source)!;
    expect(result.start).toEqual(d(3, 9));
    expect(result.end).toEqual(d(3, 10));
    expect(result.allDay).toBe(false);
    expect(result.color).toBe('success');
    expect(result.source).toBe(source);
  });

  it('makes all-day events span whole days with an exclusive end', () => {
    const result = norm('trip', d(3, 15), d(5, 9), { allDay: true });
    expect(result.start).toEqual(d(3));
    expect(result.end).toEqual(d(6));
  });

  it('drops invalid starts and repairs invalid ends', () => {
    expect(normalizeEvent(event('x', new Date('nope'), d(3)))).toBeNull();
    expect(norm('y', d(3, 10), d(3, 9)).end).toEqual(d(3, 10));
    expect(normalizeEvent({ id: 'z', title: 'z', start: d(3, 10), end: 'nope' })!.end).toEqual(d(3, 10));
  });
});

describe('normalizeEvents', () => {
  it('sorts by start, then longest first', () => {
    const result = normalizeEvents([
      event('late', d(3, 12), d(3, 13)),
      event('short', d(3, 9), d(3, 10)),
      event('long', d(3, 9), d(3, 11)),
      event('bad', new Date(NaN), d(3)),
    ]);
    expect(result.map((item) => item.id)).toEqual(['long', 'short', 'late']);
    expect(normalizeEvents(undefined)).toEqual([]);
  });
});

describe('splitEventByDay', () => {
  it('returns one segment for a same-day event', () => {
    const [segment, ...rest] = splitEventByDay(norm('a', d(3, 9, 30), d(3, 11)));
    expect(rest).toHaveLength(0);
    expect(segment.date).toEqual(d(3));
    expect(segment.startMinutes).toBe(570);
    expect(segment.endMinutes).toBe(660);
    expect(segment.startsBefore).toBe(false);
    expect(segment.continuesAfter).toBe(false);
  });

  it('splits an overnight event at midnight', () => {
    const segments = splitEventByDay(norm('night', d(3, 22), d(4, 2)));
    expect(segments).toHaveLength(2);
    expect(segments[0]).toMatchObject({ startMinutes: 1320, endMinutes: 1440, startsBefore: false, continuesAfter: true });
    expect(segments[1]).toMatchObject({ startMinutes: 0, endMinutes: 120, startsBefore: true, continuesAfter: false });
    expect(segments[1].date).toEqual(d(4));
  });

  it('does not spill into the day an event ends at midnight of', () => {
    const segments = splitEventByDay(norm('late', d(3, 22), d(4, 0)));
    expect(segments).toHaveLength(1);
    expect(segments[0].endMinutes).toBe(1440);
    expect(segments[0].continuesAfter).toBe(false);
  });

  it('covers each day of an all-day event and clips to a range', () => {
    const trip = norm('trip', d(3), d(6), { allDay: true });
    expect(splitEventByDay(trip).map((segment) => segment.date.getDate())).toEqual([3, 4, 5, 6]);
    expect(splitEventByDay(trip, d(5), d(6)).map((segment) => segment.date.getDate())).toEqual([5]);
    expect(splitEventByDay(trip, d(5), d(6))[0]).toMatchObject({ startsBefore: true, continuesAfter: true });
  });

  it('keeps a zero-length event on its day', () => {
    const segments = splitEventByDay(norm('ping', d(3, 9), d(3, 9)));
    expect(segments).toHaveLength(1);
    expect(segments[0].startMinutes).toBe(540);
  });
});

describe('splitEventByWeek', () => {
  it('splits at week boundaries, honouring firstDayOfWeek', () => {
    // Thu March 5 – Tue March 10
    const trip = norm('trip', d(5), d(10), { allDay: true });
    const sunday = splitEventByWeek(trip, 0);
    expect(sunday).toHaveLength(2);
    expect(sunday[0]).toMatchObject({ startIndex: 4, span: 3, startsBefore: false, continuesAfter: true });
    expect(sunday[1]).toMatchObject({ startIndex: 0, span: 3, startsBefore: true, continuesAfter: false });
    expect(sunday[1].weekStart).toEqual(d(8));

    const monday = splitEventByWeek(trip, 1);
    expect(monday[0]).toMatchObject({ startIndex: 3, span: 4 });
    expect(monday[1]).toMatchObject({ startIndex: 0, span: 2 });
  });

  it('returns one segment for an event inside a week', () => {
    expect(splitEventByWeek(norm('a', d(3, 9), d(3, 10)))).toEqual([
      expect.objectContaining({ startIndex: 2, span: 1, startsBefore: false, continuesAfter: false }),
    ]);
  });
});

describe('queries', () => {
  it('finds the events of a day', () => {
    const events = normalizeEvents([
      event('a', d(3, 9), d(3, 10)),
      event('night', d(3, 22), d(4, 2)),
      event('trip', d(4), d(5), { allDay: true }),
      event('ends-midnight', d(2, 20), d(3, 0)),
    ]);
    expect(getEventsForDay(events, d(3, 12)).map((item) => item.id)).toEqual(['a', 'night']);
    expect(getEventsForDay(events, d(4)).map((item) => item.id)).toEqual(['night', 'trip']);
  });

  it('classifies multi-day and all-day-like events', () => {
    expect(isMultiDay(norm('a', d(3, 9), d(3, 10)))).toBe(false);
    expect(isMultiDay(norm('night', d(3, 22), d(4, 2)))).toBe(true);
    expect(isMultiDay(norm('midnight', d(3, 22), d(4, 0)))).toBe(false);
    expect(isAllDayLike(norm('night', d(3, 22), d(4, 2)))).toBe(false);
    expect(isAllDayLike(norm('conf', d(3, 9), d(5, 17)))).toBe(true);
    expect(isAllDayLike(norm('day', d(3), d(3), { allDay: true }))).toBe(true);
  });
});
