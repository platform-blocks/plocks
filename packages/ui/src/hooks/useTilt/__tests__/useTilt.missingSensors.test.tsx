import React from 'react';
import { View } from 'react-native';
import { fireEvent, render } from '@testing-library/react-native';

import { resetOptionalModuleCache } from '../../../utils/optionalModule';
import { subscribeOrientation } from '../orientation';
import { useTilt, type UseTiltReturn } from '../useTilt';

// expo-sensors is not installed in this workspace, which is the case under test.
describe('useTilt without expo-sensors', () => {
  beforeEach(() => resetOptionalModuleCache());

  it('reports no orientation source', () => {
    expect(subscribeOrientation(() => {})).toBeNull();
  });

  it('stays pointer-only, without throwing or warning', () => {
    const error = jest.spyOn(console, 'error').mockImplementation(() => {});
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const latest: { current: UseTiltReturn | null } = { current: null };
    function Probe() {
      const tilt = useTilt({ gyroscope: true, trackWindow: true });
      latest.current = tilt;
      return <View testID="target" ref={tilt.ref} {...tilt.handlers} />;
    }
    const api = render(<Probe />);
    fireEvent(api.getByTestId('target'), 'touchStart', { nativeEvent: { pageX: 0, pageY: 0 } });
    expect(latest.current!.roll.value).toBe(-1);
    expect(error).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
    error.mockRestore();
    warn.mockRestore();
  });
});
