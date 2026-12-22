import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { WeekPicker } from '..';
import { QuarterPicker } from '../../QuarterPicker';
import { PlocksProvider } from '@plocks/ui';

it('adds and removes a whole week when pressing different days in the same row', () => {
  const change = jest.fn();
  const view = render(<PlocksProvider><WeekPicker locale="en-US" type="multiple" defaultDate={new Date(2026,2,10)}
    firstDayOfWeek={1} onChange={change} /></PlocksProvider>);
  fireEvent.press(view.getByLabelText('Tuesday, March 10, 2026'));
  expect(change).toHaveBeenLastCalledWith([new Date(2026,2,9)]);
  expect(view.getByLabelText('Sunday, March 15, 2026')).toBeSelected();
  fireEvent.press(view.getByLabelText('Wednesday, March 11, 2026'));
  expect(change).toHaveBeenLastCalledWith([]);
});

it('toggles quarters independently across calendar years', () => {
  const change = jest.fn();
  const view = render(<PlocksProvider><QuarterPicker type="multiple" defaultValue={[new Date(2026,0,1)]} onChange={change} /></PlocksProvider>);
  fireEvent.press(view.getByLabelText('Next year'));
  fireEvent.press(view.getByLabelText('Q2 2027'));
  expect(change).toHaveBeenLastCalledWith([new Date(2026,0,1), new Date(2027,3,1)]);
});
