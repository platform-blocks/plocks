import React from 'react';
import { render, screen } from '@testing-library/react-native';

import { Calendar } from '../Calendar';
import { getMonthWeeks } from '../utils';

// February 2026 starts on a Sunday and has 28 days: exactly four weeks.
const FEB_2026 = new Date(2026, 1, 1);
// May 2026 starts on a Friday and has 31 days: it touches six weeks.
const MAY_2026 = new Date(2026, 4, 1);

describe('getMonthWeeks', () => {
  it('always returns six weeks by default', () => {
    expect(getMonthWeeks(FEB_2026)).toHaveLength(6);
    expect(getMonthWeeks(MAY_2026)).toHaveLength(6);
  });

  it('drops the weeks holding no day of the month without consistentWeeks', () => {
    expect(getMonthWeeks(FEB_2026, 0, false)).toHaveLength(4);
    // With Monday first, February 1 (a Sunday) sits alone in a leading week.
    expect(getMonthWeeks(FEB_2026, 1, false)).toHaveLength(5);
    expect(getMonthWeeks(MAY_2026, 0, false)).toHaveLength(6);
    expect(getMonthWeeks(FEB_2026, 0, false).flat()).toHaveLength(28);
  });
});

describe('Calendar consistentWeeks', () => {
  it('renders the trailing outside weeks by default and omits them when turned off', () => {
    const { rerender } = render(<Calendar defaultDate={FEB_2026} />);
    // Six rows: the grid runs on into March.
    expect(screen.getByLabelText('Saturday, March 14, 2026')).toBeTruthy();

    rerender(<Calendar defaultDate={FEB_2026} consistentWeeks={false} />);
    expect(screen.getByLabelText('Saturday, February 28, 2026')).toBeTruthy();
    expect(screen.queryByLabelText('Sunday, March 1, 2026')).toBeNull();
    expect(screen.queryByLabelText('Saturday, March 14, 2026')).toBeNull();
  });
});
