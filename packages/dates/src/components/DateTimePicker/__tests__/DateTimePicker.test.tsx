/**
 * DateTimePicker (native): the field is a button announcing label + value; the
 * panel composes the Calendar and the TimePicker wheels and, in a sheet or
 * modal, holds the pick as a draft until Apply.
 */
import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';

import type { FieldHandle } from '@plocks/ui';
import { DateTimePicker } from '../DateTimePicker';
import { InlineDateTimePicker } from '../InlineDateTimePicker';
import { formatDateTime } from '../format';

jest.mock('@plocks/ui', () => {
  const { View } = require('react-native');
  return { ...jest.requireActual('@plocks/ui'), Icon: () => <View /> };
});

const START = new Date(2026, 2, 3, 14, 30);
const trigger = () => screen.getByTestId('dtp-trigger');
const expanded = () =>
  (trigger().props.accessibilityState as { expanded?: boolean } | undefined)?.expanded ?? trigger().props['aria-expanded'];
const lastValue = (mock: jest.Mock) => mock.mock.calls[mock.mock.calls.length - 1][0] as Date;

describe('formatDateTime', () => {
  const date = new Date(2026, 2, 3, 14, 5, 9);

  it('formats date and time tokens, 24-hour and 12-hour', () => {
    expect(formatDateTime(date, 'MMM d, yyyy HH:mm', 'en-US')).toBe('Mar 3, 2026 14:05');
    expect(formatDateTime(date, 'dd/MM/yy hh:mm:ss A', 'en-US')).toBe('03/03/26 02:05:09 PM');
    expect(formatDateTime(date, 'DD.MM.YYYY H:mm a', 'en-US')).toBe('03.03.2026 14:05 pm');
  });

  it('keeps bracketed text literal and localizes month names', () => {
    expect(formatDateTime(date, 'MMMM d [at] HH:mm', 'en-US')).toBe('March 3 at 14:05');
    expect(formatDateTime(date, 'd MMMM yyyy', 'fr-FR')).toBe('3 mars 2026');
  });
});

describe('DateTimePicker (native)', () => {
  it('is a button named by its label that shows the formatted value', () => {
    render(<DateTimePicker testID="dtp" label="Starts" defaultValue={START} />);
    expect(screen.getByRole('button', { name: 'Starts' })).toBe(trigger());
    expect(screen.getByText('Mar 3, 2026 14:30')).toBeTruthy();
  });

  it('honours valueFormat, withSeconds and timeFormat in the field', () => {
    const { rerender } = render(<DateTimePicker testID="dtp" defaultValue={START} valueFormat="dd/MM/yyyy HH:mm" />);
    expect(screen.getByText('03/03/2026 14:30')).toBeTruthy();
    rerender(<DateTimePicker testID="dtp" defaultValue={START} withSeconds timeFormat={12} />);
    expect(screen.getByText('Mar 3, 2026 02:30:00 PM')).toBeTruthy();
  });

  it('drafts the pick until Apply (applyOnSubmit by default), keeping the time of day', () => {
    const onChange = jest.fn();
    const onClose = jest.fn();
    render(<DateTimePicker testID="dtp" label="Starts" defaultValue={START} onChange={onChange} onClose={onClose} />);

    fireEvent.press(trigger());
    expect(expanded()).toBe(true);
    // Calendar and wheels in one panel.
    expect(screen.getByLabelText('Hour')).toBeTruthy();
    expect(screen.getByLabelText('Minute')).toBeTruthy();

    fireEvent.press(screen.getByLabelText('Tuesday, March 10, 2026'));
    expect(onChange).not.toHaveBeenCalled();
    expect(expanded()).toBe(true);

    fireEvent.press(screen.getByText('Apply'));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(lastValue(onChange)).toEqual(new Date(2026, 2, 10, 14, 30));
    expect(onClose).toHaveBeenCalled();
    expect(expanded()).toBe(false);
    expect(screen.getByText('Mar 10, 2026 14:30')).toBeTruthy();
  });

  it('discards the draft on Cancel and on the sheet close button', () => {
    const onChange = jest.fn();
    render(<DateTimePicker testID="dtp" label="Starts" defaultValue={START} onChange={onChange} />);

    fireEvent.press(trigger());
    fireEvent.press(screen.getByLabelText('Tuesday, March 10, 2026'));
    fireEvent.press(screen.getByText('Cancel'));
    expect(expanded()).toBe(false);

    fireEvent.press(trigger());
    fireEvent.press(screen.getByLabelText('Wednesday, March 11, 2026'));
    fireEvent.press(screen.getByLabelText('Close'));

    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByText('Mar 3, 2026 14:30')).toBeTruthy();
    // Reopening starts from the committed value again, not the old draft.
    fireEvent.press(trigger());
    fireEvent.press(screen.getByText('Apply'));
    expect(onChange).not.toHaveBeenCalled();
  });

  it('edits the time with the wheels', () => {
    const onChange = jest.fn();
    render(<DateTimePicker testID="dtp" defaultValue={START} onChange={onChange} minuteStep={15} />);
    fireEvent.press(trigger());
    fireEvent.press(screen.getByText('45'));
    fireEvent.press(screen.getByText('Apply'));
    expect(lastValue(onChange)).toEqual(new Date(2026, 2, 3, 14, 45));
  });

  it('changes the value on every pick with applyOnSubmit={false}; Done only closes', () => {
    const onChange = jest.fn();
    render(
      <DateTimePicker testID="dtp" defaultValue={START} onChange={onChange} applyOnSubmit={false} submitButtonLabel="OK" />
    );
    fireEvent.press(trigger());
    expect(screen.queryByText('Cancel')).toBeNull();
    fireEvent.press(screen.getByLabelText('Tuesday, March 10, 2026'));
    expect(lastValue(onChange)).toEqual(new Date(2026, 2, 10, 14, 30));
    expect(expanded()).toBe(true);
    fireEvent.press(screen.getByText('OK'));
    expect(expanded()).toBe(false);
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('fills the draft from a preset, and commits it when closeDropdownOnPresetSelect is set', () => {
    const onChange = jest.fn();
    const presets = [
      { label: 'Launch', value: new Date(2026, 2, 20, 9, 0) },
      { label: 'Review', value: '2026-04-02T16:15' },
    ];
    const { rerender } = render(
      <DateTimePicker testID="dtp" defaultValue={START} onChange={onChange} presets={presets} />
    );
    fireEvent.press(trigger());
    fireEvent.press(screen.getByRole('button', { name: 'Review' }));
    expect(onChange).not.toHaveBeenCalled();
    // The calendar followed the preset into April.
    expect(screen.getByLabelText('Thursday, April 2, 2026')).toBeTruthy();
    fireEvent.press(screen.getByText('Apply'));
    expect(lastValue(onChange)).toEqual(new Date(2026, 3, 2, 16, 15));

    rerender(
      <DateTimePicker testID="dtp" defaultValue={START} onChange={onChange} presets={presets} closeDropdownOnPresetSelect />
    );
    fireEvent.press(trigger());
    fireEvent.press(screen.getByRole('button', { name: 'Launch' }));
    expect(lastValue(onChange)).toEqual(new Date(2026, 2, 20, 9, 0));
    expect(expanded()).toBe(false);
  });

  it('clears through the clear button and the ref, and stays shut when disabled', () => {
    const onChange = jest.fn();
    const onOpen = jest.fn();
    const ref = React.createRef<FieldHandle>();
    const { rerender } = render(
      <DateTimePicker ref={ref} testID="dtp" label="Starts" clearable clearButtonLabel="Clear start" defaultValue={START} onChange={onChange} />
    );
    fireEvent.press(screen.getByLabelText('Clear start'));
    expect(onChange).toHaveBeenLastCalledWith(null);
    expect(screen.getByText('Pick date and time')).toBeTruthy();
    expect(typeof ref.current?.focus).toBe('function');

    rerender(<DateTimePicker testID="dtp" label="Starts" disabled onOpen={onOpen} />);
    fireEvent.press(trigger());
    expect(onOpen).not.toHaveBeenCalled();
  });

  it('forwards the field props (error, required) to the frame', () => {
    render(<DateTimePicker testID="dtp" label="Starts" error="Pick a time" required />);
    expect(screen.getByRole('alert')).toBeTruthy();
    expect(trigger().props.accessibilityLabel ?? trigger().props['aria-label']).toBe('Starts, required');
  });
});

describe('InlineDateTimePicker (native)', () => {
  it('is a named group that emits one Date for day and time picks', () => {
    const onChange = jest.fn();
    render(<InlineDateTimePicker defaultValue={START} onChange={onChange} minuteStep={15} />);
    expect(screen.getByLabelText('Date and time').props.role).toBe('group');

    fireEvent.press(screen.getByLabelText('Thursday, March 5, 2026'));
    expect(lastValue(onChange)).toEqual(new Date(2026, 2, 5, 14, 30));
    fireEvent.press(screen.getByText('45'));
    expect(lastValue(onChange)).toEqual(new Date(2026, 2, 5, 14, 45));
  });

  it('holds the result inside minDate / maxDate, to the minute', () => {
    const onChange = jest.fn();
    render(
      <InlineDateTimePicker
        defaultValue={new Date(2026, 2, 5, 8, 0)}
        minDate={new Date(2026, 2, 3, 10, 0)}
        maxDate={new Date(2026, 2, 20, 18, 0)}
        onChange={onChange}
      />
    );
    // The first allowed day stays pressable although the limit is mid-day…
    fireEvent.press(screen.getByLabelText('Tuesday, March 3, 2026'));
    // …and 08:00 on that day is raised to the limit.
    expect(lastValue(onChange)).toEqual(new Date(2026, 2, 3, 10, 0));
    // Days before the limit are disabled.
    onChange.mockClear();
    fireEvent.press(screen.getByLabelText('Monday, March 2, 2026'));
    expect(onChange).not.toHaveBeenCalled();
  });

  it('ignores input when disabled', () => {
    const onChange = jest.fn();
    render(<InlineDateTimePicker defaultValue={START} onChange={onChange} disabled />);
    fireEvent.press(screen.getByLabelText('Thursday, March 5, 2026'));
    expect(onChange).not.toHaveBeenCalled();
  });
});
