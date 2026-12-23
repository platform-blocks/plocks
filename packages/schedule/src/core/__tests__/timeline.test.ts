import { normalizeEvents } from '../events';
import {
  axisToDate,
  axisToOffset,
  createTimelineAxis,
  dateToAxis,
  dragToAxisDelta,
  dragToResizeDelta,
  getRowOffsets,
  getVisibleRows,
  layoutTimeline,
  layoutTimelineRow,
  moveTimelineEvent,
  resizeTimelineEvent,
  rowIndexAt,
  shiftTimelineEvent,
} from '../timeline';
import type { ScheduleEvent } from '../types';

const d = (day: number, hours = 0, minutes = 0) => new Date(2026, 2, day, hours, minutes);
const event = (id: number, start: Date, end: Date, extra: Partial<ScheduleEvent> = {}): ScheduleEvent => ({
  id,
  title: `e${id}`,
  start,
  end,
  ...extra,
});
const day = createTimelineAxis({ days: [d(3)] });
const office = createTimelineAxis({ days: [d(2), d(3), d(4)], minTime: 480, maxTime: 1080, slotDuration: 30, slotWidth: 40 });
// Friday and Monday: the weekend between them is hidden.
const split = createTimelineAxis({ days: [d(6), d(9)], minTime: 480, maxTime: 1080 });

describe('createTimelineAxis', () => {
  it('measures the axis', () => {
    expect(day).toMatchObject({ span: 1440, length: 1440, slotDuration: 60, slotWidth: 64, slotsPerDay: 24, dayWidth: 1536, width: 1536 });
    expect(office).toMatchObject({ span: 600, length: 1800, slotsPerDay: 20, dayWidth: 800, width: 2400 });
  });

  it('falls back on invalid slots and hours', () => {
    const axis = createTimelineAxis({ days: [d(3)], slotDuration: 0, slotWidth: -1, minTime: 600, maxTime: 300 });
    expect(axis).toMatchObject({ slotDuration: 60, slotWidth: 64, minTime: 600, maxTime: 601 });
  });
});

describe('dateToAxis / axisToDate', () => {
  it('maps times to axis minutes and back', () => {
    expect(dateToAxis(d(3, 9, 30), day)).toBe(570);
    expect(axisToDate(570, day)).toEqual(d(3, 9, 30));
    expect(dateToAxis(d(3, 9), office)).toBe(660);
    expect(axisToDate(660, office)).toEqual(d(3, 9));
    expect(axisToOffset(660, office)).toBe(880);
  });

  it('clamps hidden hours to the next shown minute', () => {
    expect(dateToAxis(d(3, 6), office)).toBe(600);
    expect(dateToAxis(d(3, 20), office)).toBe(1200);
    expect(dateToAxis(d(1, 12), office)).toBe(0);
    expect(dateToAxis(d(9, 12), office)).toBe(1800);
  });

  it('skips hidden days', () => {
    expect(dateToAxis(d(7, 12), split)).toBe(600);
    expect(dateToAxis(d(9, 9), split)).toBe(660);
    expect(axisToDate(660, split)).toEqual(d(9, 9));
  });

  it('reads a day boundary as the end of the earlier day on the end edge', () => {
    expect(axisToDate(600, office)).toEqual(d(3, 8));
    expect(axisToDate(600, office, 'end')).toEqual(d(2, 18));
    expect(axisToDate(1440, day, 'end')).toEqual(d(4));
    expect(axisToDate(1800, office)).toEqual(d(4, 18));
    expect(axisToDate(-50, office)).toEqual(d(2, 8));
    expect(axisToDate(0, office, 'end')).toEqual(d(2, 8));
  });
});

describe('layoutTimelineRow', () => {
  it('stacks overlapping events in lanes and reuses freed lanes', () => {
    const events = normalizeEvents([
      event(1, d(3, 9), d(3, 11)),
      event(2, d(3, 10), d(3, 12)),
      event(3, d(3, 10, 30), d(3, 11, 30)),
      event(4, d(3, 11), d(3, 13)),
      event(5, d(3, 15), d(3, 16)),
    ]);
    const { segments, laneCount } = layoutTimelineRow(events, day);
    expect(segments.map((segment) => [segment.event.id, segment.start, segment.end, segment.lane])).toEqual([
      [1, 540, 660, 0],
      [2, 600, 720, 1],
      [3, 630, 690, 2],
      [4, 660, 780, 0],
      [5, 900, 960, 0],
    ]);
    expect(laneCount).toBe(3);
    expect(segments.every((segment) => !segment.startsBefore && !segment.continuesAfter)).toBe(true);
  });

  it('treats short events as occupying their minimum width', () => {
    const events = normalizeEvents([event(1, d(3, 9), d(3, 9, 5)), event(2, d(3, 9, 10), d(3, 10))]);
    expect(layoutTimelineRow(events, day).laneCount).toBe(1);
    expect(layoutTimelineRow(events, day, { minDuration: 30 }).segments.map((segment) => segment.lane)).toEqual([0, 1]);
  });

  it('clips events to the axis and the shown hours', () => {
    const events = normalizeEvents([
      event(1, d(1, 12), d(2, 10)),
      event(2, d(3, 16), d(4, 9)),
      event(3, d(3, 19), d(3, 23)),
      event(4, d(4, 17), d(6, 12)),
      event(5, d(8, 9), d(8, 10)),
      event(6, d(3, 12), d(3, 12)),
      event(7, d(3, 20), d(3, 20)),
    ]);
    const { segments } = layoutTimelineRow(events, office);
    const byId = new Map(segments.map((segment) => [segment.event.id, segment]));
    expect([...byId.keys()].sort()).toEqual([1, 2, 4, 6]);
    expect(byId.get(1)).toMatchObject({ start: 0, end: 120, startsBefore: true, continuesAfter: false });
    // 16:00 – 18:00 on the 3rd, then 08:00 – 09:00 on the 4th: one continuous bar.
    expect(byId.get(2)).toMatchObject({ start: 1080, end: 1260, startsBefore: false, continuesAfter: false });
    expect(byId.get(4)).toMatchObject({ start: 1740, end: 1800, startsBefore: false, continuesAfter: true });
    expect(byId.get(6)).toMatchObject({ start: 840, end: 840 });
  });

  it('shows all-day events as whole-day bars', () => {
    const events = normalizeEvents([event(1, d(3), d(4), { allDay: true }), event(2, d(1), d(2), { allDay: true })]);
    const { segments } = layoutTimelineRow(events, office);
    expect(segments.map((segment) => [segment.event.id, segment.start, segment.end, segment.startsBefore, segment.continuesAfter])).toEqual([
      [2, 0, 600, true, false],
      [1, 600, 1800, false, false],
    ]);
    const full = layoutTimelineRow(normalizeEvents([event(1, d(3), d(3), { allDay: true })]), day).segments[0];
    expect(full).toMatchObject({ start: 0, end: 1440, startsBefore: false, continuesAfter: false });
  });

  it('lays out every resource', () => {
    const a = normalizeEvents([event(1, d(3, 9), d(3, 10))]);
    const layout = layoutTimeline([a, [], a], day);
    expect(layout.rows.map((row) => row.laneCount)).toEqual([1, 0, 1]);
  });
});

describe('row windowing', () => {
  const offsets = getRowOffsets([44, 44, 66, 44, 100]);

  it('sums row heights', () => {
    expect(offsets).toEqual([0, 44, 88, 154, 198, 298]);
    expect(getRowOffsets([])).toEqual([0]);
  });

  it('finds the row at an offset', () => {
    expect(rowIndexAt(offsets, -10)).toBe(0);
    expect(rowIndexAt(offsets, 0)).toBe(0);
    expect(rowIndexAt(offsets, 43)).toBe(0);
    expect(rowIndexAt(offsets, 44)).toBe(1);
    expect(rowIndexAt(offsets, 153)).toBe(2);
    expect(rowIndexAt(offsets, 5000)).toBe(4);
    expect(rowIndexAt([0], 10)).toBe(0);
  });

  it('returns the rows around the viewport', () => {
    expect(getVisibleRows(offsets, 0, 100)).toEqual([0, 2]);
    expect(getVisibleRows(offsets, 90, 60)).toEqual([2, 2]);
    expect(getVisibleRows(offsets, 90, 60, 50)).toEqual([0, 4]);
    expect(getVisibleRows(offsets, 9000, 100)).toEqual([4, 4]);
    expect(getVisibleRows([0], 0, 100)).toEqual([0, -1]);
    const many = getRowOffsets(Array.from({ length: 500 }, () => 44));
    const [first, last] = getVisibleRows(many, 4400, 600, 240);
    expect([first, last]).toEqual([94, 119]);
  });
});

describe('dragging on the axis', () => {
  it('snaps a travel to slots and keeps the bar on the axis', () => {
    // 64px per hour.
    expect(dragToAxisDelta(100, day, 540, 600)).toBe(120);
    expect(dragToAxisDelta(-20, day, 540, 600)).toBe(0);
    expect(dragToAxisDelta(-5000, day, 540, 600)).toBe(-540);
    expect(dragToAxisDelta(5000, day, 540, 600)).toBe(840);
    // Whole days for an all-day bar: 800px per day.
    expect(dragToAxisDelta(700, office, 600, 1200, office.span)).toBe(600);
    expect(dragToAxisDelta(300, office, 600, 1200, office.span)).toBe(0);
  });

  it('moves a timed event, across hidden hours when it has to', () => {
    const [review] = normalizeEvents([event(1, d(3, 16), d(3, 17))]);
    const segment = layoutTimelineRow([review], office).segments[0];
    expect(moveTimelineEvent(review, segment, office, 60)).toEqual({ start: d(3, 17), end: d(3, 18) });
    // Three hours later is 09:00 the next morning on an 08:00 – 18:00 axis.
    expect(moveTimelineEvent(review, segment, office, 180)).toEqual({ start: d(4, 9), end: d(4, 10) });
    expect(moveTimelineEvent(review, segment, office, 0)).toEqual({ start: d(3, 16), end: d(3, 17) });
  });

  it('moves an all-day event by whole days and reports an inclusive end', () => {
    const [trip] = normalizeEvents([event(1, d(6), d(6), { allDay: true })]);
    const segment = layoutTimelineRow([trip], split).segments[0];
    // One shown day later is Monday the 9th.
    expect(moveTimelineEvent(trip, segment, split, split.span)).toEqual({ start: d(9), end: d(9) });
    expect(moveTimelineEvent(trip, segment, split, 0)).toEqual({ start: d(6), end: d(6) });
    expect(shiftTimelineEvent(trip, -60)).toEqual({ start: d(5), end: d(5) });
  });

  it('shifts a timed event by minutes from the keyboard', () => {
    const [review] = normalizeEvents([event(1, d(3, 16), d(3, 17))]);
    expect(shiftTimelineEvent(review, -30)).toEqual({ start: d(3, 15, 30), end: d(3, 16, 30) });
  });

  it('resizes from the end edge, at least one slot long', () => {
    const [review] = normalizeEvents([event(1, d(3, 9), d(3, 11))]);
    const segment = layoutTimelineRow([review], day).segments[0];
    expect(dragToResizeDelta(70, day, segment.start, segment.end)).toBe(60);
    expect(dragToResizeDelta(-5000, day, segment.start, segment.end)).toBe(-60);
    expect(dragToResizeDelta(50000, day, segment.start, segment.end)).toBe(780);
    expect(resizeTimelineEvent(review, segment, day, 60)).toEqual({ start: d(3, 9), end: d(3, 12) });
    expect(resizeTimelineEvent(review, segment, day, 780)).toEqual({ start: d(3, 9), end: d(4) });
    expect(resizeTimelineEvent(review, segment, day, -5000)).toEqual({ start: d(3, 9), end: d(3, 9, 1) });
  });
});
