import React from 'react';
import { Text, TextInput, View } from 'react-native';
import { act, render, screen } from '@testing-library/react';

import { useFocusWithin } from '../useFocusWithin';

function Group({ onFocus, onBlur }: { onFocus?: () => void; onBlur?: () => void }) {
  const { ref, handlers, focused } = useFocusWithin({ onFocus, onBlur });
  return (
    <View>
      <View ref={ref} {...handlers}>
        <TextInput testID="first" />
        <TextInput testID="second" />
      </View>
      <TextInput testID="outside" />
      <Text>{focused ? 'focused' : 'blurred'}</Text>
    </View>
  );
}

describe('useFocusWithin (web)', () => {
  it('tracks focus entering and leaving the container', () => {
    const onFocus = jest.fn();
    const onBlur = jest.fn();
    render(<Group onFocus={onFocus} onBlur={onBlur} />);
    expect(screen.getByText('blurred')).toBeTruthy();

    act(() => screen.getByTestId('first').focus());
    expect(screen.getByText('focused')).toBeTruthy();
    expect(onFocus).toHaveBeenCalledTimes(1);

    act(() => screen.getByTestId('outside').focus());
    expect(screen.getByText('blurred')).toBeTruthy();
    expect(onBlur).toHaveBeenCalledTimes(1);
  });

  it('stays focused while focus moves between children', () => {
    const onFocus = jest.fn();
    const onBlur = jest.fn();
    render(<Group onFocus={onFocus} onBlur={onBlur} />);

    act(() => screen.getByTestId('first').focus());
    act(() => screen.getByTestId('second').focus());
    expect(screen.getByText('focused')).toBeTruthy();
    expect(onFocus).toHaveBeenCalledTimes(1);
    expect(onBlur).not.toHaveBeenCalled();
  });

  it('blurs when focus leaves the document', () => {
    render(<Group />);
    const first = screen.getByTestId('first');
    act(() => first.focus());
    act(() => first.blur());
    expect(screen.getByText('blurred')).toBeTruthy();
  });
});
