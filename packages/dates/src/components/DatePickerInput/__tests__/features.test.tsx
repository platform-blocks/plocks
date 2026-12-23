/**
 * DatePickerInput (native): pills, presets, dropdownType and applyOnSubmit.
 */
import React from 'react';
import { StyleSheet } from 'react-native';
import { fireEvent, render, screen, within } from '@testing-library/react-native';

import { DatePickerInput } from '../DatePickerInput';
import { resolveDropdownKind } from '../dropdownType';

jest.mock('@plocks/ui', () => {
  const { View } = require('react-native');
  return { ...jest.requireActual('@plocks/ui'), Icon: () => <View /> };
});

const calendarProps = { defaultDate: new Date(2026, 2, 1) };
const trigger = () => screen.getByTestId('dpi-trigger');
const expanded = () =>
  (trigger().props.accessibilityState as { expanded?: boolean } | undefined)?.expanded ?? trigger().props['aria-expanded'];
const sheetStyle = () => StyleSheet.flatten(screen.getByTestId('dpi-sheet-content').props.style);
const day = (n: number) => new Date(2026, 2, n);

describe('resolveDropdownKind', () => {
  it('passes a plain value through and falls back when there is none', () => {
    expect(resolveDropdownKind('sheet', 'lg')).toBe('sheet');
    expect(resolveDropdownKind(undefined, 'lg')).toBe('modal');
    expect(resolveDropdownKind(undefined, 'lg', 'popover')).toBe('popover');
  });

  it('takes the entry of the largest breakpoint at or below the current one', () => {
    const value = { base: 'sheet', md: 'popover' } as const;
    expect(resolveDropdownKind(value, 'base')).toBe('sheet');
    expect(resolveDropdownKind(value, 'xs')).toBe('sheet');
    expect(resolveDropdownKind(value, 'sm')).toBe('sheet');
    expect(resolveDropdownKind(value, 'md')).toBe('popover');
    expect(resolveDropdownKind(value, 'xl')).toBe('popover');
    expect(resolveDropdownKind({ lg: 'popover' }, 'sm')).toBe('modal');
  });
});

describe('DatePickerInput valueDisplay="pills"', () => {
  const values = [day(3), day(10), day(17)];

  it('shows one removable pill per date and removes a date from its pill', () => {
    const onChange = jest.fn();
    render(
      <DatePickerInput testID="dpi" label="Days" type="multiple" valueDisplay="pills" displayFormat="MMM d" defaultValue={values} onChange={onChange} />
    );
    const pills = within(screen.getByTestId('dpi-pills'));
    expect(pills.getByText('Mar 3')).toBeTruthy();
    expect(pills.getByText('Mar 10')).toBeTruthy();
    expect(pills.getByText('Mar 17')).toBeTruthy();
    // The trigger still reports the whole value to assistive technology.
    expect((trigger().props.accessibilityValue as { text?: string }).text).toBe('Mar 3, Mar 10, Mar 17');

    fireEvent.press(screen.getByLabelText('Remove Mar 10'));
    expect(onChange).toHaveBeenLastCalledWith([values[0], values[2]]);
    expect(within(screen.getByTestId('dpi-pills')).queryByText('Mar 10')).toBeNull();
    // Removing a pill does not open the picker.
    expect(expanded()).toBe(false);
  });

  it('collapses values past maxDisplayedValues into "+N"', () => {
    render(
      <DatePickerInput testID="dpi" type="multiple" valueDisplay="pills" maxDisplayedValues={1} displayFormat="MMM d" defaultValue={values} />
    );
    const pills = within(screen.getByTestId('dpi-pills'));
    expect(pills.getByText('Mar 3')).toBeTruthy();
    expect(pills.queryByText('Mar 10')).toBeNull();
    expect(screen.getByTestId('dpi-pills-more').props.children).toEqual(['+', 2]);
  });

  it('offers no remove buttons when read-only, and keeps text for other types', () => {
    const { unmount } = render(
      <DatePickerInput testID="dpi" type="multiple" valueDisplay="pills" readOnly displayFormat="MMM d" defaultValue={values} />
    );
    expect(screen.getByTestId('dpi-pills')).toBeTruthy();
    expect(screen.queryByLabelText('Remove Mar 3')).toBeNull();
    unmount();

    render(<DatePickerInput testID="dpi" valueDisplay="pills" displayFormat="MMM d" defaultValue={day(3)} />);
    expect(screen.queryByTestId('dpi-pills')).toBeNull();
    expect(screen.getByText('Mar 3')).toBeTruthy();
  });

  it('defaults to comma-separated text', () => {
    render(<DatePickerInput testID="dpi" type="multiple" displayFormat="MMM d" defaultValue={values} />);
    expect(screen.queryByTestId('dpi-pills')).toBeNull();
    expect(screen.getByText('Mar 3, Mar 10, Mar 17')).toBeTruthy();
  });
});

describe('DatePickerInput presets', () => {
  const presets = [
    { label: 'Kick-off', value: '2026-03-12' },
    { label: 'Launch', value: () => new Date(2026, 4, 20) },
    { label: 'Broken', value: 'not a date' },
  ];

  it('picks a preset, moving the calendar to its month, and marks the match as pressed', () => {
    const onChange = jest.fn();
    render(
      <DatePickerInput testID="dpi" label="Date" closeOnSelect={false} calendarProps={calendarProps} presets={presets} onChange={onChange} />
    );
    fireEvent.press(trigger());
    expect(screen.getByLabelText('Presets').props.role).toBe('group');
    expect(screen.queryByRole('button', { name: 'Broken' })).toBeNull();

    fireEvent.press(screen.getByRole('button', { name: 'Launch' }));
    expect(onChange).toHaveBeenLastCalledWith(new Date(2026, 4, 20));
    expect(screen.getByLabelText('Wednesday, May 20, 2026')).toBeTruthy();
    expect(expanded()).toBe(true);

    fireEvent.press(screen.getByRole('button', { name: 'Kick-off' }));
    // A date-only string is the local day, not UTC midnight.
    expect(onChange).toHaveBeenLastCalledWith(new Date(2026, 2, 12));
  });

  it('closes on a preset with closeDropdownOnPresetSelect', () => {
    const onChange = jest.fn();
    render(
      <DatePickerInput testID="dpi" calendarProps={calendarProps} presets={presets} closeDropdownOnPresetSelect onChange={onChange} />
    );
    fireEvent.press(trigger());
    fireEvent.press(screen.getByRole('button', { name: 'Kick-off' }));
    expect(expanded()).toBe(false);
    expect(screen.getByText('March 12, 2026')).toBeTruthy();
  });

  it('sets a whole range from a [start, end] preset and disables presets outside the limits', () => {
    const onChange = jest.fn();
    render(
      <DatePickerInput
        testID="dpi"
        type="range"
        calendarProps={{ ...calendarProps, maxDate: new Date(2026, 3, 30) }}
        presets={[
          { label: 'First week', value: [day(2), '2026-03-08'] },
          { label: 'Too late', value: new Date(2026, 6, 1) },
        ]}
        onChange={onChange}
      />
    );
    fireEvent.press(trigger());
    fireEvent.press(screen.getByRole('button', { name: 'First week' }));
    expect(onChange).toHaveBeenLastCalledWith([day(2), day(8)]);

    onChange.mockClear();
    fireEvent.press(screen.getByRole('button', { name: 'Too late' }));
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe('DatePickerInput dropdownType', () => {
  it('is a centered card by default and a bottom sheet with "sheet"', () => {
    const { rerender } = render(<DatePickerInput testID="dpi" calendarProps={calendarProps} />);
    fireEvent.press(trigger());
    expect(sheetStyle().borderWidth).toBe(1);
    fireEvent.press(screen.getByLabelText('Close'));

    rerender(<DatePickerInput testID="dpi" calendarProps={calendarProps} dropdownType="sheet" />);
    fireEvent.press(trigger());
    expect(sheetStyle()).toMatchObject({ width: '100%', borderWidth: 0, borderBottomStartRadius: 0 });
  });

  it('shows the centered card for "popover" on native, and resolves a responsive object', () => {
    const { rerender } = render(<DatePickerInput testID="dpi" calendarProps={calendarProps} dropdownType="popover" />);
    fireEvent.press(trigger());
    expect(sheetStyle().borderWidth).toBe(1);
    fireEvent.press(screen.getByLabelText('Close'));

    rerender(<DatePickerInput testID="dpi" calendarProps={calendarProps} dropdownType={{ base: 'sheet' }} />);
    fireEvent.press(trigger());
    expect(sheetStyle().borderWidth).toBe(0);
  });
});

describe('DatePickerInput applyOnSubmit', () => {
  it('holds a single pick as a draft until Apply', () => {
    const onChange = jest.fn();
    render(<DatePickerInput testID="dpi" label="Date" applyOnSubmit calendarProps={calendarProps} onChange={onChange} />);
    fireEvent.press(trigger());
    fireEvent.press(screen.getByLabelText('Tuesday, March 10, 2026'));
    // Nothing committed, and the panel stays open for the confirmation.
    expect(onChange).not.toHaveBeenCalled();
    expect(expanded()).toBe(true);

    fireEvent.press(screen.getByText('Apply'));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenLastCalledWith(day(10));
    expect(expanded()).toBe(false);
    expect(screen.getByText('March 10, 2026')).toBeTruthy();
  });

  it('discards the draft on Cancel and on the close button', () => {
    const onChange = jest.fn();
    render(
      <DatePickerInput testID="dpi" applyOnSubmit cancelLabel="Never mind" defaultValue={day(3)} onChange={onChange} />
    );
    fireEvent.press(trigger());
    fireEvent.press(screen.getByLabelText('Tuesday, March 10, 2026'));
    fireEvent.press(screen.getByText('Never mind'));
    expect(expanded()).toBe(false);

    fireEvent.press(trigger());
    fireEvent.press(screen.getByLabelText('Wednesday, March 11, 2026'));
    fireEvent.press(screen.getByLabelText('Close'));

    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByText('March 3, 2026')).toBeTruthy();
  });

  it('drafts multiple dates with a live summary, Clear and a custom apply label', () => {
    const onChange = jest.fn();
    render(
      <DatePickerInput testID="dpi" type="multiple" applyOnSubmit applyLabel="Save" calendarProps={calendarProps} onChange={onChange} />
    );
    fireEvent.press(trigger());
    fireEvent.press(screen.getByLabelText('Monday, March 2, 2026'));
    fireEvent.press(screen.getByLabelText('Wednesday, March 4, 2026'));
    expect(screen.getByText('2 dates selected')).toBeTruthy();
    fireEvent.press(screen.getByText('Clear'));
    expect(screen.getByText('0 dates selected')).toBeTruthy();
    fireEvent.press(screen.getByLabelText('Friday, March 6, 2026'));
    expect(onChange).not.toHaveBeenCalled();

    fireEvent.press(screen.getByText('Save'));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenLastCalledWith([day(6)]);
  });

  it('is off by default: a pick commits and closes straight away', () => {
    const onChange = jest.fn();
    render(<DatePickerInput testID="dpi" calendarProps={calendarProps} onChange={onChange} />);
    fireEvent.press(trigger());
    expect(screen.queryByText('Apply')).toBeNull();
    fireEvent.press(screen.getByLabelText('Tuesday, March 10, 2026'));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(expanded()).toBe(false);
  });
});
