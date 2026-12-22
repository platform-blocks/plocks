import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import { PhoneInput } from '..';
it('separates pasted and edited extension digits from E.164', () => {
  const change = jest.fn();
  const view = render(<PhoneInput withExtension label="Office" onChange={change} />);
  fireEvent.changeText(view.getByLabelText('Office'), '+1 415 555 0100 ext. 008');
  expect(view.getByDisplayValue('008')).toBeTruthy();
  expect(change).toHaveBeenLastCalledWith('4155550100', '+1 (415) 555-0100', expect.objectContaining({ extension: '008', e164: '+14155550100' }));
  fireEvent.changeText(view.getByLabelText('Extension'), '031');
  expect(change.mock.lastCall[2].extension).toBe('031');
});
