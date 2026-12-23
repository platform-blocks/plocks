import React from 'react';
import { act, fireEvent, render as rtlRender, screen, within } from '@testing-library/react';

import { PlocksProvider } from '@plocks/ui';
import { __resetLayerStackForTests } from '@plocks/ui/test-utils';
import { Calendar } from '../../Calendar/Calendar';
import { MaskedDateInput } from '../../MaskedDateInput';
import { TimePickerInput } from '../../TimePickerInput';
import { DatePickerInput } from '../DatePickerInput';

const render = (ui: React.ReactElement) => rtlRender(<PlocksProvider>{ui}</PlocksProvider>);

const originalRect = Element.prototype.getBoundingClientRect;
beforeAll(() => {
  Element.prototype.getBoundingClientRect = function getBoundingClientRect() {
    return { x: 20, y: 40, top: 40, left: 20, right: 320, bottom: 80, width: 300, height: 40, toJSON: () => ({}) } as DOMRect;
  };
});
afterAll(() => {
  Element.prototype.getBoundingClientRect = originalRect;
});
beforeEach(() => __resetLayerStackForTests());

const flush = async () => {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 150));
  });
};

const calendarProps = { defaultDate: new Date(2026, 2, 1) };
const day = (n: number) => new Date(2026, 2, n);

describe('Calendar consistentWeeks (DOM)', () => {
  // February 2026: Sunday the 1st to Saturday the 28th, exactly four weeks.
  const rows = () => within(screen.getByRole('grid', { name: 'February 2026' })).getAllByRole('row');

  it('renders six week rows by default and only the month\'s weeks when turned off', () => {
    const view = render(<Calendar defaultDate={new Date(2026, 1, 1)} />);
    // One weekday header row + six weeks.
    expect(rows()).toHaveLength(7);
    view.rerender(
      <PlocksProvider>
        <Calendar defaultDate={new Date(2026, 1, 1)} consistentWeeks={false} />
      </PlocksProvider>
    );
    expect(rows()).toHaveLength(5);
  });
});

describe('DatePickerInput pills (DOM)', () => {
  it('draws the pills beside the trigger, never inside the button', () => {
    const onChange = jest.fn();
    render(
      <DatePickerInput
        label="Days off"
        type="multiple"
        valueDisplay="pills"
        displayFormat="MMM d"
        defaultValue={[day(3), day(10)]}
        onChange={onChange}
      />
    );
    const button = screen.getByRole('button', { name: 'Days off' });
    // The trigger keeps the whole value as its text.
    expect(button.textContent).toContain('Mar 3, Mar 10');
    const remove = screen.getByRole('button', { name: 'Remove Mar 3' });
    expect(button.contains(remove)).toBe(false);

    fireEvent.click(remove);
    expect(onChange).toHaveBeenLastCalledWith([day(10)]);
    expect(screen.queryByRole('button', { name: 'Remove Mar 3' })).toBeNull();
    expect(button.getAttribute('aria-expanded')).toBe('false');
  });
});

describe('DatePickerInput dropdownType / applyOnSubmit (DOM)', () => {
  it('resolves a responsive dropdownType against the viewport (popover on a desktop width)', async () => {
    const onChange = jest.fn();
    render(
      <DatePickerInput
        label="Due"
        dropdownType={{ base: 'sheet', md: 'popover' }}
        applyOnSubmit
        calendarProps={calendarProps}
        onChange={onChange}
      />
    );
    const button = screen.getByRole('button', { name: 'Due' });
    fireEvent.click(button);
    await flush();
    const dialog = screen.getByRole('dialog', { name: 'Select date' });
    // Anchored popover, so `applyOnSubmit` does not apply: the pick commits.
    expect(button.getAttribute('aria-controls')).toBe(dialog.id);
    expect(within(dialog).queryByRole('button', { name: 'Apply' })).toBeNull();
    fireEvent.click(within(dialog).getByRole('gridcell', { name: 'Tuesday, March 10, 2026' }));
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('discards an applyOnSubmit draft on Escape and commits it on Apply', async () => {
    const onChange = jest.fn();
    render(<DatePickerInput label="Due" applyOnSubmit calendarProps={calendarProps} onChange={onChange} />);
    const button = screen.getByRole('button', { name: 'Due' });

    fireEvent.click(button);
    await flush();
    fireEvent.click(screen.getByRole('gridcell', { name: 'Tuesday, March 10, 2026' }));
    fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' });
    await flush();
    expect(onChange).not.toHaveBeenCalled();
    expect(button.getAttribute('aria-expanded')).toBe('false');

    fireEvent.click(button);
    await flush();
    fireEvent.click(screen.getAllByRole('gridcell', { name: 'Wednesday, March 11, 2026' }).pop() as HTMLElement);
    fireEvent.click(screen.getAllByRole('button', { name: 'Apply' }).pop() as HTMLElement);
    await flush();
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenLastCalledWith(day(11));
    expect(button.textContent).toContain('March 11, 2026');
  });
});

describe('TimePickerInput popover (DOM)', () => {
  it('anchors the panel to the typed field with dropdownType="popover"', async () => {
    const onChange = jest.fn();
    render(<TimePickerInput label="Start" dropdownType="popover" presets={['09:00']} onChange={onChange} />);
    fireEvent.click(screen.getByRole('button', { name: 'Choose time' }));
    await flush();
    const dialog = screen.getByRole('dialog', { name: 'Select time' });
    expect(dialog.getAttribute('aria-modal')).not.toBe('true');
    fireEvent.click(within(dialog).getByRole('button', { name: '09:00' }));
    expect(onChange).toHaveBeenLastCalledWith({ hours: 9, minutes: 0 });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Done' }));
    await flush();
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

describe('MaskedDateInput presets (DOM)', () => {
  it('lists presets in the calendar popover with aria-pressed, and picks one', async () => {
    const onChange = jest.fn();
    render(
      <MaskedDateInput
        label="Due date"
        defaultValue={new Date(2026, 0, 10)}
        onChange={onChange}
        presets={[
          { label: 'Start', value: '2026-01-10' },
          { label: 'Deadline', value: new Date(2026, 2, 20) },
        ]}
        closeDropdownOnPresetSelect
      />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Choose date' }));
    const group = await screen.findByRole('group', { name: 'Presets' });
    expect(within(group).getByRole('button', { name: 'Start' }).getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(within(group).getByRole('button', { name: 'Deadline' }));
    expect(onChange).toHaveBeenLastCalledWith(new Date(2026, 2, 20));
    expect((screen.getByRole('textbox', { name: 'Month' }) as HTMLInputElement).value).toBe('03');
  });
});
