import { getWeekDays } from '../dates';
import { columnDayDelta, dragToColumnDelta, dragToMinuteDelta, moveEvent, resizeEvent } from '../drag';
import { normalizeEvent } from '../events';

const d = (day: number, hours = 0, minutes = 0) => new Date(2026, 2, day, hours, minutes);
const meeting = normalizeEvent({ id: 1, title: 'Meeting', start: d(3, 9), end: d(3, 10, 30) })!;

describe('drag helpers', () => {
  it('moves an event keeping its duration', () => {
    expect(moveEvent(meeting, 0, 45)).toEqual({ start: d(3, 9, 45), end: d(3, 11, 15) });
    expect(moveEvent(meeting, 2, -60)).toEqual({ start: d(5, 8), end: d(5, 9, 30) });
  });

  it('resizes the end and enforces a minimum duration', () => {
    expect(resizeEvent(meeting, 30, 30)).toEqual({ start: d(3, 9), end: d(3, 11) });
    expect(resizeEvent(meeting, -300, 30)).toEqual({ start: d(3, 9), end: d(3, 9, 30) });
  });

  it('snaps pointer travel to slots and clamps to the shown hours', () => {
    const bounds = { startMinutes: 540, endMinutes: 630, minTime: 480, maxTime: 1080 };
    // 24px per 30-minute slot
    expect(dragToMinuteDelta(30, 24, 30, bounds)).toBe(30);
    expect(dragToMinuteDelta(11, 24, 30, bounds)).toBe(0);
    expect(dragToMinuteDelta(-200, 24, 30, bounds)).toBe(-60);
    expect(dragToMinuteDelta(2000, 24, 30, bounds)).toBe(450);
  });

  it('turns horizontal travel into day columns', () => {
    expect(dragToColumnDelta(130, 100, 2, 7)).toBe(1);
    expect(dragToColumnDelta(-900, 100, 2, 7)).toBe(-2);
    expect(dragToColumnDelta(900, 100, 2, 7)).toBe(4);
    expect(dragToColumnDelta(50, 0, 2, 7)).toBe(0);
  });

  it('counts hidden weekend days between columns', () => {
    const weekdays = getWeekDays(d(4), { firstDayOfWeek: 3, withWeekendDays: false }); // Wed Thu Fri | Mon Tue
    expect(columnDayDelta(weekdays, 2, 3)).toBe(3);
    expect(columnDayDelta(weekdays, 1, 0)).toBe(-1);
  });
});
