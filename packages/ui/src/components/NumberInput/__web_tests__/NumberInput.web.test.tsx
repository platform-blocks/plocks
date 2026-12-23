import React from 'react';
import { fireEvent, render as rtlRender, screen } from '@testing-library/react';

import { PlocksProvider } from '../../../core/theme/PlocksProvider';
import { NumberInput } from '../NumberInput';

const render = (ui: React.ReactElement) => rtlRender(<PlocksProvider>{ui}</PlocksProvider>);

describe('NumberInput (react-native-web DOM)', () => {
  it('is a labelled spinbutton exposing its range', () => {
    render(<NumberInput label="Quantity" defaultValue={3} min={0} max={10} />);
    const spin = screen.getByRole('spinbutton', { name: 'Quantity' });
    expect(spin.getAttribute('aria-valuenow')).toBe('3');
    expect(spin.getAttribute('aria-valuemin')).toBe('0');
    expect(spin.getAttribute('aria-valuemax')).toBe('10');
    expect(spin.getAttribute('aria-valuetext')).toBe('3');
  });

  it('steps with ArrowUp / ArrowDown (Shift multiplies)', () => {
    const onChange = jest.fn();
    render(<NumberInput label="Quantity" defaultValue={3} onChange={onChange} shiftMultiplier={5} />);
    const spin = screen.getByRole('spinbutton', { name: 'Quantity' });

    fireEvent.keyDown(spin, { key: 'ArrowUp' });
    expect(onChange).toHaveBeenLastCalledWith(4);
    expect(spin.getAttribute('aria-valuenow')).toBe('4');

    fireEvent.keyDown(spin, { key: 'ArrowDown', shiftKey: true });
    expect(onChange).toHaveBeenLastCalledWith(-1);
  });

  it('steps by largeStep on Shift+Arrow and PageUp / PageDown, and by smallStep on Alt+Arrow', () => {
    const onChange = jest.fn();
    render(<NumberInput label="Quantity" defaultValue={50} largeStep={20} smallStep={0.5} onChange={onChange} />);
    const spin = screen.getByRole('spinbutton', { name: 'Quantity' });

    fireEvent.keyDown(spin, { key: 'PageUp' });
    expect(onChange).toHaveBeenLastCalledWith(70);
    fireEvent.keyDown(spin, { key: 'PageDown' });
    expect(onChange).toHaveBeenLastCalledWith(50);
    fireEvent.keyDown(spin, { key: 'ArrowUp', shiftKey: true });
    expect(onChange).toHaveBeenLastCalledWith(70);
    fireEvent.keyDown(spin, { key: 'ArrowDown', altKey: true });
    expect(onChange).toHaveBeenLastCalledWith(69.5);
  });

  it('pages by step × shiftMultiplier when largeStep is not set', () => {
    const onChange = jest.fn();
    render(<NumberInput label="Quantity" defaultValue={0} step={2} onChange={onChange} />);
    fireEvent.keyDown(screen.getByRole('spinbutton', { name: 'Quantity' }), { key: 'PageUp' });
    expect(onChange).toHaveBeenLastCalledWith(20);
  });

  it('controlsPosition="sides" puts the decrement button before the field and the increment after', () => {
    render(<NumberInput label="Quantity" defaultValue={1} withControls controlsPosition="sides" />);
    const spin = screen.getByRole('spinbutton', { name: 'Quantity' });
    const minus = screen.getByRole('button', { name: 'Decrease value' });
    const plus = screen.getByRole('button', { name: 'Increase value' });
    expect(minus.compareDocumentPosition(spin) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(spin.compareDocumentPosition(plus) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('names its step buttons', () => {
    render(<NumberInput label="Quantity" defaultValue={1} withSideButtons />);
    expect(screen.getByRole('button', { name: 'Increase value' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Decrease value' })).toBeTruthy();
  });

  it('marks the spinbutton invalid and links its error', () => {
    render(<NumberInput id="qty" label="Quantity" error="Too many" />);
    const spin = screen.getByRole('spinbutton', { name: 'Quantity' });
    expect(spin.getAttribute('aria-invalid')).toBe('true');
    expect(spin.getAttribute('aria-describedby')).toBe('qty-error');
  });

  it('is named by an HTML label element, not only aria-labelledby', () => {
    render(<NumberInput label="Base note" description="MIDI number of the bottom-left key" defaultValue={36} />);
    const spin = screen.getByRole('spinbutton', { name: 'Base note' });
    const labelId = spin.getAttribute('aria-labelledby') as string;
    expect(document.getElementById(labelId)?.textContent).toBe('Base note');
    const label = document.querySelector(`label[for="${spin.id}"]`);
    expect(label?.textContent).toBe('Base note');
    expect(label?.contains(document.getElementById(labelId))).toBe(true);
  });
});
