/**
 * MaskedDateInput (native): the calendar opens in a sheet; presets,
 * dropdownType and applyOnSubmit.
 */
import React from 'react';
import { StyleSheet } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { MaskedDateInput } from '..';

jest.mock('@plocks/ui', () => {
  const { View } = require('react-native');
  return { ...jest.requireActual('@plocks/ui'), Icon: () => <View /> };
});

const START = new Date(2026, 0, 10);
const presets = [
  { label: 'Deadline', value: new Date(2026, 2, 20) },
  { label: 'Stand-up', value: () => new Date(2026, 0, 12, 9, 30) },
];
const open = () => fireEvent.press(screen.getByLabelText('Choose date'));
const segment = (name: string) => screen.getByLabelText(name).props.value as string;

describe('MaskedDateInput presets', () => {
  it('fills the segments from a preset and keeps the calendar open by default', () => {
    const onChange = jest.fn();
    render(<MaskedDateInput label="Due" defaultValue={START} presets={presets} onChange={onChange} />);
    open();
    expect(screen.getByLabelText('Presets').props.role).toBe('group');
    fireEvent.press(screen.getByRole('button', { name: 'Deadline' }));
    expect(onChange).toHaveBeenLastCalledWith(new Date(2026, 2, 20));
    expect([segment('Month'), segment('Day'), segment('Year')]).toEqual(['03', '20', '2026']);
    // Still open, and on the preset's month.
    expect(screen.getByLabelText('Friday, March 20, 2026')).toBeTruthy();
  });

  it('closes on a preset with closeDropdownOnPresetSelect, taking the preset time with withTime', () => {
    const onChange = jest.fn();
    render(
      <MaskedDateInput label="Due" withTime defaultValue={START} presets={presets} closeDropdownOnPresetSelect onChange={onChange} />
    );
    open();
    fireEvent.press(screen.getByRole('button', { name: 'Stand-up' }));
    expect(onChange).toHaveBeenLastCalledWith(new Date(2026, 0, 12, 9, 30));
    expect([segment('Hour'), segment('Minute')]).toEqual(['09', '30']);
    expect(screen.queryByLabelText('Presets')).toBeNull();
  });
});

describe('MaskedDateInput dropdownType / applyOnSubmit', () => {
  it('opens a bottom sheet with dropdownType="sheet"', () => {
    render(<MaskedDateInput testID="masked" label="Due" defaultValue={START} dropdownType="sheet" />);
    open();
    const card = screen.getByTestId('masked-sheet-content');
    expect(StyleSheet.flatten(card.props.style)).toMatchObject({ width: '100%', borderWidth: 0 });
  });

  it('holds the picked day until Apply and drops it on Cancel', () => {
    const onChange = jest.fn();
    render(<MaskedDateInput label="Due" defaultValue={START} applyOnSubmit onChange={onChange} />);
    open();
    fireEvent.press(screen.getByLabelText('Thursday, January 15, 2026'));
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.press(screen.getByText('Cancel'));
    expect(segment('Day')).toBe('10');

    open();
    fireEvent.press(screen.getByLabelText('Friday, January 16, 2026'));
    fireEvent.press(screen.getByText('Apply'));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenLastCalledWith(new Date(2026, 0, 16));
    expect(segment('Day')).toBe('16');
    expect(screen.queryByText('Apply')).toBeNull();
  });
});
