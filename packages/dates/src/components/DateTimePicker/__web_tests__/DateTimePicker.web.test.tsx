import React from 'react';
import { act, fireEvent, render as rtlRender, screen, within } from '@testing-library/react';

import { PlocksProvider } from '@plocks/ui';
import { __resetLayerStackForTests } from '@plocks/ui/test-utils';
import { DateTimePicker } from '../DateTimePicker';
import { InlineDateTimePicker } from '../InlineDateTimePicker';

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

const START = new Date(2026, 2, 3, 14, 30);

describe('DateTimePicker (react-native-web DOM)', () => {
  it('is a button that pops up a dialog holding a calendar grid and time sliders', async () => {
    render(<DateTimePicker label="Starts" defaultValue={START} />);
    const button = screen.getByRole('button', { name: 'Starts' });
    expect(button.textContent).toContain('Mar 3, 2026 14:30');
    expect(button.getAttribute('aria-haspopup')).toBe('dialog');

    fireEvent.click(button);
    await flush();
    const dialog = screen.getByRole('dialog', { name: 'Select date and time' });
    expect(within(dialog).getByRole('grid', { name: 'March 2026' })).toBeTruthy();
    expect(within(dialog).getByRole('slider', { name: 'Hour' })).toBeTruthy();
    expect(within(dialog).getByRole('slider', { name: 'Minute' })).toBeTruthy();
    expect(within(dialog).getByRole('button', { name: 'Cancel' })).toBeTruthy();
  });

  it('commits the drafted day on Apply and discards it on Escape', async () => {
    const onChange = jest.fn();
    render(<DateTimePicker label="Starts" defaultValue={START} onChange={onChange} />);
    const button = screen.getByRole('button', { name: 'Starts' });

    fireEvent.click(button);
    await flush();
    fireEvent.click(screen.getByRole('gridcell', { name: 'Tuesday, March 10, 2026' }));
    fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' });
    await flush();
    expect(onChange).not.toHaveBeenCalled();
    expect(button.getAttribute('aria-expanded')).toBe('false');

    fireEvent.click(button);
    await flush();
    fireEvent.click(screen.getAllByRole('gridcell', { name: 'Tuesday, March 10, 2026' }).pop() as HTMLElement);
    fireEvent.click(screen.getAllByRole('button', { name: 'Apply' }).pop() as HTMLElement);
    await flush();
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0][0]).toEqual(new Date(2026, 2, 10, 14, 30));
    expect(button.textContent).toContain('Mar 10, 2026 14:30');
  });

  it('changes the value live in a popover (no draft), with Done instead of Cancel / Apply', async () => {
    const onChange = jest.fn();
    render(<DateTimePicker label="Starts" defaultValue={START} onChange={onChange} dropdownType="popover" />);
    const button = screen.getByRole('button', { name: 'Starts' });
    fireEvent.click(button);
    await flush();
    const dialog = screen.getByRole('dialog', { name: 'Select date and time' });
    expect(button.getAttribute('aria-controls')).toBe(dialog.id);
    expect(within(dialog).queryByRole('button', { name: 'Cancel' })).toBeNull();
    fireEvent.click(within(dialog).getByRole('gridcell', { name: 'Tuesday, March 10, 2026' }));
    expect(onChange.mock.calls[0][0]).toEqual(new Date(2026, 2, 10, 14, 30));
    fireEvent.click(within(dialog).getByRole('button', { name: 'Done' }));
    await flush();
    expect(button.getAttribute('aria-expanded')).toBe('false');
  });
});

describe('InlineDateTimePicker (react-native-web DOM)', () => {
  it('marks the preset matching the exact date and time as pressed', () => {
    const onChange = jest.fn();
    render(
      <InlineDateTimePicker
        defaultValue={START}
        onChange={onChange}
        presets={[
          { label: 'Kick-off', value: START },
          { label: 'Same day, later', value: new Date(2026, 2, 3, 18, 0) },
        ]}
      />
    );
    const group = screen.getByRole('group', { name: 'Presets' });
    const kickoff = within(group).getByRole('button', { name: 'Kick-off' });
    const later = within(group).getByRole('button', { name: 'Same day, later' });
    expect(kickoff.getAttribute('aria-pressed')).toBe('true');
    expect(later.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(later);
    expect(onChange).toHaveBeenLastCalledWith(new Date(2026, 2, 3, 18, 0));
    expect(later.getAttribute('aria-pressed')).toBe('true');
  });
});
