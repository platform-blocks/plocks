import React from 'react';
import { fireEvent, render as rtlRender, screen } from '@testing-library/react';

import { PlocksProvider } from '../../../core/theme/PlocksProvider';
import { Persona } from '../Persona';

const render = (ui: React.ReactElement) => rtlRender(<PlocksProvider>{ui}</PlocksProvider>);

describe('Persona (react-native-web DOM)', () => {
  it('exposes the presence dot as a named image', () => {
    render(<Persona name="Ada Lovelace" presence={{ status: 'busy', outOfOffice: true }} />);
    expect(screen.getByRole('img', { name: 'Busy, out of office' })).toBeTruthy();
    expect(screen.getByText('Ada Lovelace')).toBeTruthy();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('is a focusable, named button', () => {
    const onPress = jest.fn();
    render(<Persona name="Ada Lovelace" secondaryText="Engineer" presence="away" onPress={onPress} />);
    const button = screen.getByRole('button', { name: 'Ada Lovelace, Engineer, Away' });
    expect(button.tabIndex).toBe(0);

    fireEvent.click(button);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('is disabled for assistive technology and pointer alike', () => {
    const onPress = jest.fn();
    render(<Persona name="Ada Lovelace" onPress={onPress} disabled />);
    const button = screen.getByRole('button');
    expect(button.getAttribute('aria-disabled')).toBe('true');
    fireEvent.click(button);
    expect(onPress).not.toHaveBeenCalled();
  });

  it('forwards a ref and testID to the root', () => {
    const ref = React.createRef<unknown>();
    render(<Persona ref={ref as never} testID="persona" name="Ada Lovelace" />);
    expect(ref.current).toBe(screen.getByTestId('persona'));
  });
});
