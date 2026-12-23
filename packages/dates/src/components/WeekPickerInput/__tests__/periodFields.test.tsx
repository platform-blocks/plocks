/**
 * The period fields (week / quarter / month / year inputs) on native: pills,
 * dropdownType and applyOnSubmit.
 */
import React from 'react';
import { StyleSheet } from 'react-native';
import { fireEvent, render, screen, within } from '@testing-library/react-native';

import { MonthPickerInput } from '../../MonthPickerInput';
import { QuarterPickerInput } from '../../QuarterPickerInput';
import { YearPickerInput } from '../../YearPickerInput';
import { WeekPickerInput } from '../WeekPickerInput';

jest.mock('@plocks/ui', () => {
  const { View } = require('react-native');
  return { ...jest.requireActual('@plocks/ui'), Icon: () => <View /> };
});

const trigger = () => screen.getByTestId('field-trigger');
const expanded = () =>
  (trigger().props.accessibilityState as { expanded?: boolean } | undefined)?.expanded ?? trigger().props['aria-expanded'];
const sheetStyle = () => StyleSheet.flatten(screen.getByTestId('field-sheet-content').props.style);

describe('WeekPickerInput', () => {
  const weeks = [new Date(2026, 2, 1), new Date(2026, 2, 8), new Date(2026, 2, 15)];
  const short = (date: Date) => `W${date.getDate()}`;

  it('shows multiple weeks as removable pills with "+N" overflow', () => {
    const onChange = jest.fn();
    render(
      <WeekPickerInput
        testID="field"
        type="multiple"
        valueDisplay="pills"
        maxDisplayedValues={2}
        formatValue={short}
        defaultValue={weeks}
        onChange={onChange}
      />
    );
    const pills = within(screen.getByTestId('field-pills'));
    expect(pills.getByText('W1')).toBeTruthy();
    expect(pills.getByText('W8')).toBeTruthy();
    expect(pills.queryByText('W15')).toBeNull();
    expect(screen.getByTestId('field-pills-more').props.children).toEqual(['+', 1]);

    fireEvent.press(screen.getByLabelText('Remove W1'));
    expect(onChange).toHaveBeenLastCalledWith([weeks[1], weeks[2]]);
  });

  it('drafts the week until Apply in a bottom sheet', () => {
    const onChange = jest.fn();
    render(
      <WeekPickerInput
        testID="field"
        dropdownType="sheet"
        applyOnSubmit
        weekPickerProps={{ defaultDate: new Date(2026, 2, 1) }}
        onChange={onChange}
      />
    );
    fireEvent.press(trigger());
    expect(sheetStyle().borderWidth).toBe(0);
    fireEvent.press(screen.getByLabelText('Wednesday, March 11, 2026'));
    expect(onChange).not.toHaveBeenCalled();
    expect(expanded()).toBe(true);
    fireEvent.press(screen.getByText('Apply'));
    expect(onChange).toHaveBeenLastCalledWith(new Date(2026, 2, 8));
    expect(expanded()).toBe(false);
  });
});

describe('QuarterPickerInput', () => {
  it('discards a drafted quarter on Cancel', () => {
    const onChange = jest.fn();
    render(<QuarterPickerInput testID="field" applyOnSubmit defaultValue={new Date(2026, 0, 1)} onChange={onChange} />);
    fireEvent.press(trigger());
    fireEvent.press(screen.getByText('Q3'));
    fireEvent.press(screen.getByText('Cancel'));
    expect(onChange).not.toHaveBeenCalled();
    expect(expanded()).toBe(false);
  });
});

describe('MonthPickerInput / YearPickerInput', () => {
  it('MonthPickerInput drafts until Apply and supports the bottom sheet', () => {
    const onChange = jest.fn();
    render(
      <MonthPickerInput testID="field" dropdownType="sheet" applyOnSubmit defaultValue={new Date(2026, 0, 1)} onChange={onChange} />
    );
    fireEvent.press(trigger());
    expect(sheetStyle().borderWidth).toBe(0);
    fireEvent.press(screen.getByLabelText('June 2026'));
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.press(screen.getByText('Apply'));
    const picked = onChange.mock.calls[0][0] as Date;
    expect([picked.getFullYear(), picked.getMonth()]).toEqual([2026, 5]);
    expect(expanded()).toBe(false);
  });

  it('YearPickerInput discards the draft when the sheet is closed', () => {
    const onChange = jest.fn();
    render(<YearPickerInput testID="field" applyOnSubmit defaultValue={new Date(2026, 0, 1)} onChange={onChange} />);
    fireEvent.press(trigger());
    fireEvent.press(screen.getByText('2028'));
    fireEvent.press(screen.getByLabelText('Close'));
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByText('2026')).toBeTruthy();
  });
});
