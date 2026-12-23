import React from 'react';
import { Text } from 'react-native';
import { fireEvent, render as rtlRender, screen } from '@testing-library/react';

import { PlocksProvider } from '../../../core/theme/PlocksProvider';
import { CompareSlider } from '../CompareSlider';

const render = (ui: React.ReactElement) => rtlRender(<PlocksProvider>{ui}</PlocksProvider>);

const box = (element: HTMLElement, width = 200, height = 100) => {
  element.getBoundingClientRect = () =>
    ({ left: 0, top: 0, right: width, bottom: height, width, height, x: 0, y: 0, toJSON: () => ({}) }) as DOMRect;
};

const slider = (props: Partial<React.ComponentProps<typeof CompareSlider>> = {}) => (
  <CompareSlider testID="cs" before={<Text>Before</Text>} after={<Text>After</Text>} {...props} />
);

describe('CompareSlider (react-native-web DOM)', () => {
  // The RTL case sets the document direction; no other case may inherit it.
  afterEach(() => {
    window.localStorage.clear();
    document.documentElement.removeAttribute('dir');
  });

  it('exposes one focusable slider with a percentage value', () => {
    render(slider({ 'aria-label': 'Before and after' }));
    const handle = screen.getByRole('slider', { name: 'Before and after' });
    expect(handle.getAttribute('aria-valuemin')).toBe('0');
    expect(handle.getAttribute('aria-valuemax')).toBe('100');
    expect(handle.getAttribute('aria-valuenow')).toBe('50');
    expect(handle.getAttribute('aria-valuetext')).toBe('50%');
    expect(handle.getAttribute('aria-orientation')).toBe('horizontal');
    expect(handle.getAttribute('tabindex')).toBe('0');
    expect(screen.getByText('Before')).toBeTruthy();
    expect(screen.getByText('After')).toBeTruthy();
  });

  it('falls back to a default accessible name', () => {
    render(slider());
    expect(screen.getByRole('slider', { name: 'Comparison slider' })).toBeTruthy();
  });

  it('moves with arrows, Shift, PageUp/PageDown and Home/End', () => {
    const onChange = jest.fn();
    const onChangeEnd = jest.fn();
    render(slider({ step: 2, largeStep: 25, onChange, onChangeEnd }));
    const handle = screen.getByRole('slider');

    fireEvent.keyDown(handle, { key: 'ArrowRight' });
    fireEvent.keyDown(handle, { key: 'ArrowLeft', shiftKey: true });
    fireEvent.keyDown(handle, { key: 'PageUp' });
    fireEvent.keyDown(handle, { key: 'End' });
    fireEvent.keyDown(handle, { key: 'Home' });

    expect(onChange.mock.calls.map(([v]) => v)).toEqual([52, 32, 57, 100, 0]);
    expect(onChangeEnd.mock.calls.map(([v]) => v)).toEqual([52, 32, 57, 100, 0]);
    expect(handle.getAttribute('aria-valuenow')).toBe('0');
  });

  it('moves the divider down with ArrowDown when vertical', () => {
    const onChange = jest.fn();
    render(slider({ orientation: 'vertical', onChange }));
    const handle = screen.getByRole('slider');
    expect(handle.getAttribute('aria-orientation')).toBe('vertical');
    fireEvent.keyDown(handle, { key: 'ArrowDown' });
    fireEvent.keyDown(handle, { key: 'ArrowUp', shiftKey: true });
    expect(onChange.mock.calls.map(([v]) => v)).toEqual([51, 41]);
  });

  it('swaps the horizontal arrows under RTL', () => {
    const onChange = jest.fn();
    rtlRender(
      <PlocksProvider direction={{ initialDirection: 'rtl' }}>{slider({ onChange })}</PlocksProvider>
    );
    fireEvent.keyDown(screen.getByRole('slider'), { key: 'ArrowLeft' });
    expect(onChange).toHaveBeenLastCalledWith(51);
  });

  it('follows the pointer without a press when trackOnHover is set', () => {
    const onChange = jest.fn();
    const onChangeEnd = jest.fn();
    render(slider({ trackOnHover: true, onChange, onChangeEnd }));
    const root = screen.getByTestId('cs');
    box(root);

    fireEvent.mouseMove(root, { clientX: 40, clientY: 10 });
    expect(onChange).toHaveBeenLastCalledWith(20);
    expect(screen.getByRole('slider').getAttribute('aria-valuenow')).toBe('20');
    fireEvent.mouseMove(root, { clientX: 150, clientY: 10 });
    expect(onChange).toHaveBeenLastCalledWith(75);

    fireEvent.mouseLeave(root);
    expect(onChangeEnd).toHaveBeenCalledTimes(1);
    expect(onChangeEnd).toHaveBeenCalledWith(75);
  });

  it('ignores hover without trackOnHover, and when disabled', () => {
    const onChange = jest.fn();
    const { rerender } = render(slider({ onChange }));
    box(screen.getByTestId('cs'));
    fireEvent.mouseMove(screen.getByTestId('cs'), { clientX: 40, clientY: 10 });

    rerender(<PlocksProvider>{slider({ onChange, trackOnHover: true, disabled: true })}</PlocksProvider>);
    box(screen.getByTestId('cs'));
    fireEvent.mouseMove(screen.getByTestId('cs'), { clientX: 40, clientY: 10 });
    fireEvent.keyDown(screen.getByRole('slider'), { key: 'ArrowRight' });

    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByRole('slider').getAttribute('tabindex')).toBe('-1');
    expect(screen.getByRole('slider').getAttribute('aria-disabled')).toBe('true');
  });

  it('clips the before layer to the value', () => {
    render(slider({ defaultValue: 30 }));
    expect((screen.getByTestId('cs-before') as HTMLElement).style.width).toBe('30%');
    fireEvent.keyDown(screen.getByRole('slider'), { key: 'End' });
    expect((screen.getByTestId('cs-before') as HTMLElement).style.width).toBe('100%');
  });
});
