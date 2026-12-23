import React from 'react';
import { Text } from 'react-native';
import { fireEvent, render as rtlRender, screen } from '@testing-library/react';

import { PlocksProvider } from '../../../core/theme/PlocksProvider';
import { ColorWheel } from '../ColorWheel';

const render = (ui: React.ReactElement) => rtlRender(<PlocksProvider>{ui}</PlocksProvider>);

describe('ColorWheel (react-native-web DOM)', () => {
  afterEach(() => {
    window.localStorage.clear();
    document.documentElement.removeAttribute('dir');
  });

  it('exposes one focusable slider over 0–360 with the angle as its value text', () => {
    render(<ColorWheel defaultValue={210} aria-label="Accent hue" />);
    const wheel = screen.getByRole('slider', { name: 'Accent hue' });
    expect(wheel.getAttribute('aria-valuemin')).toBe('0');
    expect(wheel.getAttribute('aria-valuemax')).toBe('360');
    expect(wheel.getAttribute('aria-valuenow')).toBe('210');
    expect(wheel.getAttribute('aria-valuetext')).toBe('210°');
    expect(wheel.getAttribute('tabindex')).toBe('0');
  });

  it('uses a custom value text and a default name', () => {
    render(<ColorWheel defaultValue={0} valueText={(hue) => (hue === 0 ? 'Red' : String(hue))} />);
    expect(screen.getByRole('slider', { name: 'Hue' }).getAttribute('aria-valuetext')).toBe('Red');
  });

  it('steps with arrows, large-steps with Shift / PageUp / PageDown, and jumps with Home / End', () => {
    const onChange = jest.fn();
    const onChangeEnd = jest.fn();
    render(<ColorWheel defaultValue={100} step={2} largeStep={45} onChange={onChange} onChangeEnd={onChangeEnd} />);
    const wheel = screen.getByRole('slider');

    fireEvent.keyDown(wheel, { key: 'ArrowRight' });
    fireEvent.keyDown(wheel, { key: 'ArrowDown' });
    fireEvent.keyDown(wheel, { key: 'ArrowRight', shiftKey: true });
    fireEvent.keyDown(wheel, { key: 'PageUp' });
    fireEvent.keyDown(wheel, { key: 'PageDown' });
    fireEvent.keyDown(wheel, { key: 'Home' });
    fireEvent.keyDown(wheel, { key: 'End' });

    expect(onChange.mock.calls.map(([v]) => v)).toEqual([102, 100, 145, 190, 145, 0, 358]);
    expect(onChangeEnd.mock.calls.map(([v]) => v)).toEqual([102, 100, 145, 190, 145, 0, 358]);
  });

  it('wraps around in both directions', () => {
    const onChange = jest.fn();
    render(<ColorWheel defaultValue={0} onChange={onChange} />);
    const wheel = screen.getByRole('slider');
    fireEvent.keyDown(wheel, { key: 'ArrowLeft' });
    expect(wheel.getAttribute('aria-valuenow')).toBe('359');
    fireEvent.keyDown(wheel, { key: 'ArrowRight' });
    fireEvent.keyDown(wheel, { key: 'PageDown' });
    expect(onChange.mock.calls.map(([v]) => v)).toEqual([359, 0, 330]);
  });

  it('does not swap the arrows under RTL', () => {
    const onChange = jest.fn();
    rtlRender(
      <PlocksProvider direction={{ initialDirection: 'rtl' }}>
        <ColorWheel defaultValue={10} onChange={onChange} />
      </PlocksProvider>
    );
    fireEvent.keyDown(screen.getByRole('slider'), { key: 'ArrowRight' });
    expect(onChange).toHaveBeenLastCalledWith(11);
  });

  it('leaves the tab order and ignores keys when disabled', () => {
    const onChange = jest.fn();
    render(<ColorWheel disabled onChange={onChange} />);
    const wheel = screen.getByRole('slider');
    fireEvent.keyDown(wheel, { key: 'ArrowRight' });
    expect(onChange).not.toHaveBeenCalled();
    expect(wheel.getAttribute('tabindex')).toBe('-1');
    expect(wheel.getAttribute('aria-disabled')).toBe('true');
  });

  it('renders the ring as svg arcs and the children outside the slider', () => {
    render(
      <ColorWheel testID="wheel" colors={['#ff0000', '#00ff00', '#0000ff']}>
        <Text>Center</Text>
      </ColorWheel>
    );
    const root = screen.getByTestId('wheel');
    expect(root.querySelectorAll('svg path')).toHaveLength(3);
    expect(root.querySelectorAll('svg linearGradient')).toHaveLength(3);
    expect(screen.getByRole('slider').contains(screen.getByText('Center'))).toBe(false);
  });
});
