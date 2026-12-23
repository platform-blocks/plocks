import { getMonthWeeks, getWeekDays } from '../dates';
import { layoutDayEvents, layoutDaySegments } from '../dayLayout';
import { normalizeEvents } from '../events';
import { layoutMonth, layoutRow } from '../rowLayout';
import type { ScheduleEvent } from '../types';

const d = (day: number, hours = 0, minutes = 0) => new Date(2026, 2, day, hours, minutes);
const event = (id: string, start: Date, end: Date, allDay = false): ScheduleEvent => ({ id, title: id, start, end, allDay });
const byId = <T extends { event: { id: string | number } }>(items: T[]) =>
  Object.fromEntries(items.map((item) => [item.event.id, item]));

describe('layoutDayEvents', () => {
  it('gives a lone event the full width', () => {
    const [only] = layoutDayEvents(normalizeEvents([event('a', d(3, 9), d(3, 10))]), d(3));
    expect(only).toMatchObject({ column: 0, columns: 1, left: 0, width: 1, startMinutes: 540, endMinutes: 600 });
  });

  it('puts overlapping events side by side', () => {
    const layout = byId(
      layoutDayEvents(normalizeEvents([event('a', d(3, 9), d(3, 11)), event('b', d(3, 10), d(3, 12))]), d(3))
    );
    expect(layout.a).toMatchObject({ column: 0, columns: 2, left: 0, width: 0.5 });
    expect(layout.b).toMatchObject({ column: 1, columns: 2, left: 0.5, width: 0.5 });
  });

  it('reuses a column once its event has ended and keeps separate groups apart', () => {
    const layout = byId(
      layoutDayEvents(
        normalizeEvents([
          event('a', d(3, 9), d(3, 12)),
          event('b', d(3, 9), d(3, 10)),
          event('c', d(3, 10), d(3, 11)),
          event('alone', d(3, 14), d(3, 15)),
        ]),
        d(3)
      )
    );
    expect(layout.a).toMatchObject({ column: 0, columns: 2 });
    expect(layout.b).toMatchObject({ column: 1, columns: 2 });
    // b ended at 10:00, so c takes its column rather than opening a third.
    expect(layout.c).toMatchObject({ column: 1, columns: 2 });
    expect(layout.alone).toMatchObject({ column: 0, columns: 1, width: 1 });
  });

  it('widens an event into free columns on its right', () => {
    const layout = byId(
      layoutDayEvents(
        normalizeEvents([
          event('a', d(3, 9), d(3, 12)),
          event('b', d(3, 9), d(3, 10)),
          event('c', d(3, 9), d(3, 10)),
          event('d', d(3, 10, 30), d(3, 11, 30)),
        ]),
        d(3)
      )
    );
    expect(layout.a.columns).toBe(3);
    // d sits in column 1 and nothing occupies column 2 during it.
    expect(layout.d).toMatchObject({ column: 1, columnSpan: 2 });
    expect(layout.d.width).toBeCloseTo(2 / 3);
    expect(layout.b).toMatchObject({ column: 1, columnSpan: 1 });
  });

  it('treats touching events as not overlapping', () => {
    const layout = layoutDayEvents(
      normalizeEvents([event('a', d(3, 9), d(3, 10)), event('b', d(3, 10), d(3, 11))]),
      d(3)
    );
    expect(layout.map((item) => item.columns)).toEqual([1, 1]);
  });

  it('never overlaps two events in the same column', () => {
    const events = normalizeEvents(
      Array.from({ length: 40 }, (_, index) =>
        event(`e${index}`, d(3, 8 + (index % 9), (index * 7) % 60), d(3, 9 + (index % 9), (index * 13) % 60))
      )
    );
    const layout = layoutDayEvents(events, d(3));
    expect(layout).toHaveLength(40);
    for (const a of layout) {
      expect(a.left + a.width).toBeLessThanOrEqual(1 + 1e-9);
      for (const b of layout) {
        if (a === b) continue;
        const overlapInTime = a.startMinutes < b.endMinutes && b.startMinutes < a.endMinutes;
        const overlapInSpace = a.left < b.left + b.width - 1e-9 && b.left < a.left + a.width - 1e-9;
        expect(overlapInTime && overlapInSpace).toBe(false);
      }
    }
  });

  it('clips overnight events to the day and skips all-day events', () => {
    const events = normalizeEvents([
      event('night', d(3, 22), d(4, 2)),
      event('holiday', d(4), d(4), true),
      event('conference', d(3, 9), d(5, 17)),
    ]);
    expect(layoutDayEvents(events, d(4))).toEqual([
      expect.objectContaining({ startMinutes: 0, endMinutes: 120, startsBefore: true }),
    ]);
  });

  it('uses minDuration when deciding what collides', () => {
    const segments = layoutDayEvents(
      normalizeEvents([event('a', d(3, 9), d(3, 9, 5)), event('b', d(3, 9, 10), d(3, 9, 40))]),
      d(3)
    );
    expect(segments.map((item) => item.columns)).toEqual([1, 1]);
    const padded = layoutDaySegments(segments, { minDuration: 20 });
    expect(padded.map((item) => item.columns)).toEqual([2, 2]);
  });
});

describe('layoutRow', () => {
  const week = getWeekDays(d(3)); // Sun March 1 – Sat March 7

  it('spans multi-day events across columns and stacks lanes', () => {
    const row = layoutRow(
      normalizeEvents([
        event('trip', d(2), d(4), true),
        event('call', d(3, 9), d(3, 10)),
        event('lunch', d(5, 12), d(5, 13)),
      ]),
      week
    );
    const segments = byId(row.segments);
    expect(segments.trip).toMatchObject({ startIndex: 1, span: 3, lane: 0, startsBefore: false, continuesAfter: false });
    expect(segments.call).toMatchObject({ startIndex: 2, span: 1, lane: 1 });
    // Thursday is free again in lane 0.
    expect(segments.lunch).toMatchObject({ startIndex: 4, span: 1, lane: 0 });
    expect(row.laneCount).toBe(2);
    expect(row.overflow).toEqual([0, 0, 0, 0, 0, 0, 0]);
    expect(row.dayEvents[2].map((item) => item.id)).toEqual(['trip', 'call']);
  });

  it('clips events that run past the row and flags the cut ends', () => {
    const row = layoutRow(normalizeEvents([event('long', new Date(2026, 1, 26), d(12), true)]), week);
    expect(row.segments[0]).toMatchObject({ startIndex: 0, span: 7, startsBefore: true, continuesAfter: true });
  });

  it('counts what does not fit as "+N more"', () => {
    const events = normalizeEvents([
      event('a', d(3, 9), d(3, 10)),
      event('b', d(3, 10), d(3, 11)),
      event('c', d(3, 11), d(3, 12)),
      event('d', d(3, 12), d(3, 13)),
      event('trip', d(2), d(3), true),
    ]);
    const row = layoutRow(events, week, { maxLanes: 2 });
    expect(row.segments.map((segment) => segment.event.id)).toEqual(['trip', 'a']);
    expect(row.overflow).toEqual([0, 0, 3, 0, 0, 0, 0]);
    expect(row.dayEvents[2]).toHaveLength(5);
    expect(row.laneCount).toBe(2);
  });

  it('lays out over visible days only when the weekend is hidden', () => {
    const weekdays = getWeekDays(d(3), { withWeekendDays: false }); // Mon 2 – Fri 6
    const row = layoutRow(
      normalizeEvents([
        event('weekend-only', d(7, 10), d(7, 11)),
        event('fri-to-mon', d(6), d(9), true),
        event('tue', d(3, 9), d(3, 10)),
      ]),
      weekdays
    );
    const segments = byId(row.segments);
    expect(segments['weekend-only']).toBeUndefined();
    expect(segments['fri-to-mon']).toMatchObject({ startIndex: 4, span: 1, continuesAfter: true });
    expect(segments.tue).toMatchObject({ startIndex: 1, span: 1 });
  });

  it('bridges hidden mid-week days', () => {
    const days = getWeekDays(d(4), { firstDayOfWeek: 3, withWeekendDays: false }); // Wed Thu Fri | Mon Tue
    const row = layoutRow(normalizeEvents([event('fri-to-mon', d(6), d(9), true)]), days);
    expect(row.segments[0]).toMatchObject({ startIndex: 2, span: 2 });
  });
});

describe('layoutMonth', () => {
  it('lays out every week of the grid', () => {
    const weeks = getMonthWeeks(d(15));
    const layout = layoutMonth(normalizeEvents([event('trip', d(5), d(10), true)]), weeks, { maxLanes: 3 });
    expect(layout).toHaveLength(weeks.length);
    expect(layout[0].segments[0]).toMatchObject({ startIndex: 4, span: 3, continuesAfter: true });
    expect(layout[1].segments[0]).toMatchObject({ startIndex: 0, span: 3, startsBefore: true });
    expect(layout[2].segments).toHaveLength(0);
  });
});
