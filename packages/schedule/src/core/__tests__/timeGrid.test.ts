import { getWeekDays } from '../dates';
import { normalizeEvents } from '../events';
import { getBusinessSpans, getClosedSpans, getInitialScrollOffset, layoutTimeGrid, minutesToOffset } from '../timeGrid';
import type { ScheduleEvent } from '../types';

const d = (day: number, hours = 0, minutes = 0) => new Date(2026, 2, day, hours, minutes);
const event = (id: string, start: Date, end: Date, allDay = false): ScheduleEvent => ({ id, title: id, start, end, allDay });
const week = getWeekDays(d(3)); // Sun March 1 – Sat March 7

describe('layoutTimeGrid', () => {
  it('buckets timed events per day and sends all-day events to the all-day row', () => {
    const layout = layoutTimeGrid(
      normalizeEvents([
        event('a', d(3, 9), d(3, 10)),
        event('b', d(3, 9, 30), d(3, 11)),
        event('night', d(4, 22), d(5, 2)),
        event('trip', d(2), d(4), true),
        event('conference', d(5, 9), d(6, 17)),
        event('elsewhere', d(20, 9), d(20, 10)),
      ]),
      week
    );
    expect(layout.columns.map((column) => column.length)).toEqual([0, 0, 2, 1, 1, 0, 0]);
    expect(layout.columns[2].map((segment) => segment.columns)).toEqual([2, 2]);
    expect(layout.columns[4][0]).toMatchObject({ startMinutes: 0, endMinutes: 120, startsBefore: true });
    expect(layout.allDay.segments.map((segment) => [segment.event.id, segment.startIndex, segment.span])).toEqual([
      ['trip', 1, 3],
      ['conference', 4, 2],
    ]);
  });

  it('clips to the shown hours and drops what falls outside', () => {
    const layout = layoutTimeGrid(
      normalizeEvents([
        event('early', d(3, 6), d(3, 7)),
        event('straddles', d(3, 7), d(3, 9)),
        event('late', d(3, 17), d(3, 20)),
      ]),
      [d(3)],
      { minTime: 480, maxTime: 1080 }
    );
    expect(layout.columns[0].map((segment) => [segment.event.id, segment.startMinutes, segment.endMinutes])).toEqual([
      ['straddles', 480, 540],
      ['late', 1020, 1080],
    ]);
  });
});

describe('business hours', () => {
  const hours = { start: '08:30', end: 1050 }; // 08:30 – 17:30, exact minutes

  it('applies to weekdays by default and to daysOfWeek when given', () => {
    expect(getBusinessSpans(hours, d(3))).toEqual([[510, 1050]]);
    expect(getBusinessSpans(hours, d(7))).toEqual([]);
    expect(getBusinessSpans({ ...hours, daysOfWeek: [6] }, d(7))).toEqual([[510, 1050]]);
    expect(getBusinessSpans({ ...hours, daysOfWeek: [6] }, d(3))).toEqual([]);
  });

  it('merges overlapping spans', () => {
    expect(
      getBusinessSpans(
        [
          { start: '13:00', end: '17:00' },
          { start: '08:00', end: '12:00' },
          { start: '11:30', end: '13:15' },
        ],
        d(3)
      )
    ).toEqual([[480, 1020]]);
  });

  it('reports the closed spans to shade', () => {
    expect(getClosedSpans(hours, d(3), 0, 1440)).toEqual([
      [0, 510],
      [1050, 1440],
    ]);
    expect(getClosedSpans(hours, d(3), 540, 1020)).toEqual([]);
    expect(getClosedSpans(hours, d(7), 480, 1200)).toEqual([[480, 1200]]);
    expect(
      getClosedSpans([{ start: 480, end: 720 }, { start: 780, end: 1020 }], d(3), 420, 1080)
    ).toEqual([
      [420, 480],
      [720, 780],
      [1020, 1080],
    ]);
    expect(getClosedSpans(undefined, d(3), 0, 1440)).toEqual([]);
  });
});

describe('scroll offsets', () => {
  const base = { days: week, minTime: 0, maxTime: 1440, slotDuration: 30, slotHeight: 24, scrollToCurrentTime: true };

  it('converts minutes to pixels', () => {
    expect(minutesToOffset(600, 0, 30, 24)).toBe(480);
    expect(minutesToOffset(600, 480, 15, 20)).toBe(160);
  });

  it('opens an hour above the current time when today is shown', () => {
    expect(getInitialScrollOffset({ ...base, now: d(3, 14, 30) })).toBe(minutesToOffset(13.5 * 60, 0, 30, 24));
    expect(getInitialScrollOffset({ ...base, now: d(3, 0, 20) })).toBe(0);
  });

  it('falls back to initialScrollTime, then business hours, then the top', () => {
    const other = d(20, 14);
    expect(getInitialScrollOffset({ ...base, now: other, initialScrollTime: 420 })).toBe(336);
    expect(getInitialScrollOffset({ ...base, now: other, businessHours: { start: '09:00', end: '17:00' } })).toBe(408);
    expect(getInitialScrollOffset({ ...base, now: other })).toBe(0);
    expect(getInitialScrollOffset({ ...base, now: d(3, 14), scrollToCurrentTime: false, initialScrollTime: 600 })).toBe(480);
  });
});
