import React from 'react';
import { Text } from 'react-native';
import { act, render as rtlRender, screen } from '@testing-library/react';

import { PlocksProvider } from '../../../core/theme/PlocksProvider';
import { Tilt } from '../Tilt';

const render = (ui: React.ReactElement, reducedMotion = false) =>
  rtlRender(<PlocksProvider reducedMotion={reducedMotion}>{ui}</PlocksProvider>);

function frame(target: HTMLElement) {
  target.getBoundingClientRect = () => ({ left: 0, top: 0, width: 200, height: 100, right: 200, bottom: 100, x: 0, y: 0, toJSON: () => ({}) });
  return target;
}

const pointer = (target: EventTarget, type: string, clientX = 0, clientY = 0) =>
  act(() => {
    target.dispatchEvent(new MouseEvent(type, { clientX, clientY, bubbles: type !== 'pointerleave' }));
  });

describe('Tilt (react-native-web DOM)', () => {
  it('tracks the pointer over the static hit area and recentres on leave', () => {
    const onTiltChange = jest.fn();
    render(<Tilt testID="tilt" onTiltChange={onTiltChange}><Text>Card</Text></Tilt>);
    const root = frame(screen.getByTestId('tilt'));
    expect(screen.getByText('Card')).toBeTruthy();
    // The surface that rotates is inside the element the pointer is measured against.
    expect(root.contains(screen.getByTestId('tilt-surface'))).toBe(true);
    expect(root).not.toBe(screen.getByTestId('tilt-surface'));

    pointer(root, 'pointermove', 200, 0);
    expect(onTiltChange).toHaveBeenLastCalledWith({ roll: 1, tilt: -1 });
    pointer(root, 'pointermove', 100, 75);
    expect(onTiltChange).toHaveBeenLastCalledWith({ roll: 0, tilt: 0.5 });
    pointer(root, 'pointerleave');
    expect(onTiltChange).toHaveBeenLastCalledWith({ roll: 0, tilt: 0 });
  });

  it('follows the pointer across the window with trackWindow', () => {
    const onTiltChange = jest.fn();
    render(<Tilt testID="tilt" trackWindow onTiltChange={onTiltChange}><Text>Card</Text></Tilt>);
    pointer(window, 'pointermove', 0, window.innerHeight);
    expect(onTiltChange).toHaveBeenLastCalledWith({ roll: -1, tilt: 1 });
  });

  it('follows the device orientation with gyroscope', () => {
    const onTiltChange = jest.fn();
    render(<Tilt testID="tilt" gyroscope onTiltChange={onTiltChange}><Text>Card</Text></Tilt>);
    const emit = (beta: number, gamma: number) =>
      act(() => {
        window.dispatchEvent(Object.assign(new Event('deviceorientation'), { beta, gamma }));
      });
    emit(30, 0);
    emit(30, 15);
    expect(onTiltChange).toHaveBeenLastCalledWith({ roll: 0.5, tilt: 0 });
  });

  it('does not mount the glare before the surface has been measured', () => {
    render(<Tilt testID="tilt" withGlare><Text>Card</Text></Tilt>);
    // jsdom reports no layout, so the glare (which needs the surface size) is not mounted; the content still is.
    expect(screen.getByText('Card')).toBeTruthy();
    expect(screen.queryByTestId('tilt-glare')).toBeNull();
  });

  it('renders static and ignores the pointer under reduced motion', () => {
    const onTiltChange = jest.fn();
    render(
      <Tilt testID="tilt" withGlare onTiltChange={onTiltChange}>
        <Tilt.Layer testID="layer" depth={40}><Text>Card</Text></Tilt.Layer>
      </Tilt>,
      true
    );
    const root = frame(screen.getByTestId('tilt'));
    pointer(root, 'pointermove', 200, 0);
    expect(onTiltChange).not.toHaveBeenCalled();
    expect(screen.getByText('Card')).toBeTruthy();
    expect(screen.getByTestId('tilt-surface').style.transform).toBe('');
    expect(screen.getByTestId('layer').style.transform).toBe('');
  });

  it('ignores the pointer when disabled', () => {
    const onTiltChange = jest.fn();
    render(<Tilt testID="tilt" disabled onTiltChange={onTiltChange}><Text>Card</Text></Tilt>);
    pointer(frame(screen.getByTestId('tilt')), 'pointermove', 200, 0);
    expect(onTiltChange).not.toHaveBeenCalled();
  });
});
