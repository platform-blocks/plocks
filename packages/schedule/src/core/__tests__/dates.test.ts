import {
  addMonths,
  diffInDays,
  getDayRange,
  getLocaleFirstDayOfWeek,
  getMonthWeeks,
  getSlots,
  getWeekDays,
  isDayOutOfRange,
  parseTime,
  resolveFirstDayOfWeek,
  snapMinutes,
  snapToSlot,
  startOfWeek,
  toDate,
} from '../dates';

const d = (day: number, hours = 0, minutes = 0) => new Date(2026, 2, day, hours, minutes);
const dates = (days: Date[]) => days.map((day) => day.getDate());

describe('toDate', () => {
  it('accepts dates, ISO strings and timestamps, and rejects garbage', () => {
    const source = d(3, 14);
    expect(toDate(source)).toEqual(source);
    expect(toDate(source)).not.toBe(source);
    expect(toDate(source.getTime())).toEqual(source);
    expect(toDate(source.toISOString())).toEqual(source);
    expect(toDate('not a date')).toBeNull();
    // Date-only strings name a local calendar day, whatever the timezone.
    expect(toDate('2026-03-05')).toEqual(new Date(2026, 2, 5));
    expect(toDate('2026-03-05T14:30')).toEqual(new Date(2026, 2, 5, 14, 30));
    expect(toDate(undefined)).toBeNull();
  });
});

describe('week generation', () => {
  it('starts the week on firstDayOfWeek', () => {
    // Tuesday March 3, 2026
    expect(startOfWeek(d(3, 15), 0)).toEqual(d(1));
    expect(startOfWeek(d(3, 15), 1)).toEqual(d(2));
    expect(startOfWeek(d(1), 1)).toEqual(new Date(2026, 1, 23));
  });

  it('returns 7 days, or 5 without weekend days', () => {
    expect(dates(getWeekDays(d(3)))).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(dates(getWeekDays(d(3), { firstDayOfWeek: 1 }))).toEqual([2, 3, 4, 5, 6, 7, 8]);
    expect(dates(getWeekDays(d(3), { withWeekendDays: false }))).toEqual([2, 3, 4, 5, 6]);
    expect(dates(getWeekDays(d(3), { withWeekendDays: false, weekendDays: [5, 6] }))).toEqual([1, 2, 3, 4, 5]);
  });

  it('keeps hidden weekend days out even when they sit mid-week', () => {
    // Week starting Wednesday: Wed Thu Fri [Sat Sun] Mon Tue
    expect(dates(getWeekDays(d(4), { firstDayOfWeek: 3, withWeekendDays: false }))).toEqual([4, 5, 6, 9, 10]);
  });

  it('reads the first day of the week from the locale', () => {
    expect(getLocaleFirstDayOfWeek('en-US')).toBe(0);
    expect(getLocaleFirstDayOfWeek('en-GB')).toBe(1);
    expect(getLocaleFirstDayOfWeek(undefined)).toBe(0);
    expect(resolveFirstDayOfWeek(undefined, 'en-GB')).toBe(1);
    expect(resolveFirstDayOfWeek(6, 'en-GB')).toBe(6);
    expect(resolveFirstDayOfWeek(8, 'en-GB')).toBe(1);
  });
});

describe('getMonthWeeks', () => {
  it('covers the month with whole weeks', () => {
    const weeks = getMonthWeeks(d(15));
    expect(weeks).toHaveLength(5);
    expect(weeks[0][0]).toEqual(d(1));
    expect(weeks[4][6]).toEqual(new Date(2026, 3, 4));
  });

  it('pads to six rows with consistentWeeks', () => {
    expect(getMonthWeeks(d(15), { consistentWeeks: true })).toHaveLength(6);
    // February 2026 starts on a Sunday and has exactly four weeks.
    expect(getMonthWeeks(new Date(2026, 1, 10))).toHaveLength(4);
    expect(getMonthWeeks(new Date(2026, 1, 10), { consistentWeeks: true })).toHaveLength(6);
  });

  it('honours firstDayOfWeek and drops weekend columns', () => {
    const weeks = getMonthWeeks(d(15), { firstDayOfWeek: 1, withWeekendDays: false });
    expect(weeks.every((week) => week.length === 5)).toBe(true);
    // March 1, 2026 is a Sunday: its week holds no visible March day, so it is dropped.
    expect(weeks[0][0]).toEqual(d(2));
    expect(weeks).toHaveLength(5);
  });
});

describe('ranges and arithmetic', () => {
  it('builds day ranges', () => {
    expect(dates(getDayRange(d(5, 13), 4))).toEqual([5, 6, 7, 8]);
    expect(dates(getDayRange(d(5), 4, { withWeekendDays: false }))).toEqual([5, 6]);
  });

  it('clamps month arithmetic to the last day', () => {
    expect(addMonths(new Date(2026, 0, 31), 1)).toEqual(new Date(2026, 1, 28));
    expect(addMonths(new Date(2026, 2, 15), -1)).toEqual(new Date(2026, 1, 15));
  });

  it('counts calendar days', () => {
    expect(diffInDays(d(3, 23), d(4, 1))).toBe(1);
    expect(diffInDays(d(10), d(3))).toBe(-7);
  });

  it('checks min and max by calendar day', () => {
    expect(isDayOutOfRange(d(3, 8), d(3, 20))).toBe(false);
    expect(isDayOutOfRange(d(2), d(3))).toBe(true);
    expect(isDayOutOfRange(d(9), null, d(8, 23))).toBe(true);
  });
});

describe('time parsing and snapping', () => {
  it('parses HH:mm strings and minutes', () => {
    expect(parseTime('08:30')).toBe(510);
    expect(parseTime('8')).toBe(480);
    expect(parseTime(517)).toBe(517);
    expect(parseTime('24:00')).toBe(1440);
    expect(parseTime('30:00')).toBe(1440);
    expect(parseTime(-5)).toBe(0);
    expect(parseTime('nope', 60)).toBe(60);
    expect(parseTime(undefined, 1440)).toBe(1440);
  });

  it('snaps minutes to the slot grid', () => {
    expect(snapMinutes(604, 30)).toBe(600);
    expect(snapMinutes(616, 30)).toBe(630);
    expect(snapMinutes(629, 30, 'floor')).toBe(600);
    expect(snapMinutes(601, 30, 'ceil')).toBe(630);
    expect(snapMinutes(50, 20, 'floor', 15)).toBe(35);
  });

  it('snaps a date within its day', () => {
    expect(snapToSlot(d(3, 10, 14), 15)).toEqual(d(3, 10, 15));
    expect(snapToSlot(d(3, 10, 14), 15, 'floor')).toEqual(d(3, 10, 0));
    expect(snapToSlot(d(3, 23, 50), 30)).toEqual(d(4, 0, 0));
  });

  it('lists slot starts', () => {
    expect(getSlots(480, 600, 30)).toEqual([480, 510, 540, 570]);
    expect(getSlots(0, 1440, 60)).toHaveLength(24);
  });
});
