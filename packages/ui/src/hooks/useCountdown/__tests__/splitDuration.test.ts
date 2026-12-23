import { splitDuration } from '../splitDuration';

describe('splitDuration', () => {
  it('splits a duration into its parts', () => {
    expect(splitDuration(90_061_001)).toEqual({ days: 1, hours: 1, minutes: 1, seconds: 1, milliseconds: 1 });
    expect(splitDuration(59_999)).toEqual({ days: 0, hours: 0, minutes: 0, seconds: 59, milliseconds: 999 });
    expect(splitDuration(3 * 86_400_000 + 23 * 3_600_000)).toMatchObject({ days: 3, hours: 23, minutes: 0 });
  });

  it('treats negative, fractional and non-finite input safely', () => {
    const zero = { days: 0, hours: 0, minutes: 0, seconds: 0, milliseconds: 0 };
    expect(splitDuration(0)).toEqual(zero);
    expect(splitDuration(-500)).toEqual(zero);
    expect(splitDuration(Number.NaN)).toEqual(zero);
    expect(splitDuration(Infinity)).toEqual(zero);
    expect(splitDuration(1500.9)).toMatchObject({ seconds: 1, milliseconds: 500 });
  });
});
