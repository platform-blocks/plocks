/**
 * TimePickerInput (native): dropdownType and applyOnSubmit, for both the typed
 * field and the button field (`allowInput={false}`).
 */
import React from 'react';
import { StyleSheet } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { TimePickerInput } from '../TimePickerInput';

jest.mock('@plocks/ui', () => {
  const { View } = require('react-native');
  return { ...jest.requireActual('@plocks/ui'), Icon: () => <View /> };
});

const openPanel = () => fireEvent.press(screen.getByLabelText('Choose time'));
const sheetStyle = () => StyleSheet.flatten(screen.getByTestId('tpi-sheet-content').props.style);

describe('TimePickerInput dropdownType', () => {
  it('opens a centered card by default and a bottom sheet with "sheet"', () => {
    const { rerender } = render(<TimePickerInput testID="tpi" />);
    openPanel();
    expect(sheetStyle().borderWidth).toBe(1);
    fireEvent.press(screen.getByText('Done'));

    rerender(<TimePickerInput testID="tpi" dropdownType="sheet" />);
    openPanel();
    expect(sheetStyle()).toMatchObject({ width: '100%', borderWidth: 0 });
  });

  it('forwards dropdownType to the button field', () => {
    render(<TimePickerInput testID="tpi" allowInput={false} dropdownType={{ base: 'sheet' }} />);
    fireEvent.press(screen.getByTestId('tpi-trigger'));
    expect(sheetStyle().borderWidth).toBe(0);
  });
});

describe('TimePickerInput applyOnSubmit', () => {
  it('holds wheel picks as a draft until Apply', () => {
    const onChange = jest.fn();
    render(
      <TimePickerInput testID="tpi" applyOnSubmit defaultValue={{ hours: 10, minutes: 0 }} minuteStep={15} onChange={onChange} />
    );
    openPanel();
    fireEvent.press(screen.getByText('45'));
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.press(screen.getByText('Apply'));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenLastCalledWith({ hours: 10, minutes: 45 });
    expect(screen.getByDisplayValue('10:45')).toBeTruthy();
  });

  it('discards the draft on Cancel', () => {
    const onChange = jest.fn();
    render(
      <TimePickerInput testID="tpi" applyOnSubmit defaultValue={{ hours: 10, minutes: 0 }} minuteStep={15} onChange={onChange} />
    );
    openPanel();
    fireEvent.press(screen.getByText('45'));
    fireEvent.press(screen.getByText('Cancel'));
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByDisplayValue('10:00')).toBeTruthy();
    expect(screen.queryByText('Apply')).toBeNull();
  });

  it('drafts presets too, unless closeDropdownOnPresetSelect commits them', () => {
    const onChange = jest.fn();
    const { rerender } = render(
      <TimePickerInput testID="tpi" applyOnSubmit presets={['09:00', '17:30']} onChange={onChange} />
    );
    openPanel();
    fireEvent.press(screen.getByRole('button', { name: '17:30' }));
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.press(screen.getByText('Cancel'));

    rerender(
      <TimePickerInput testID="tpi" applyOnSubmit presets={['09:00', '17:30']} closeDropdownOnPresetSelect onChange={onChange} />
    );
    openPanel();
    fireEvent.press(screen.getByRole('button', { name: '17:30' }));
    expect(onChange).toHaveBeenLastCalledWith({ hours: 17, minutes: 30 });
    expect(screen.queryByText('Apply')).toBeNull();
  });
});
