import React, { Profiler } from 'react';
import { act, fireEvent, render as rtlRender, screen } from '@testing-library/react';

import { PlocksProvider } from '../../../core/theme/PlocksProvider';
import type { UseFormReturn } from '../../../form/types';
import { useForm } from '../../../form/useForm';
import { isEmail, isNotEmpty } from '../../../form/validators';
import { Form } from '..';

const render = (ui: React.ReactElement) => rtlRender(<PlocksProvider>{ui}</PlocksProvider>);

interface Values {
  email: string;
  user: { address: { city: string } };
  items: { name: string }[];
}

const initialValues: Values = { email: '', user: { address: { city: '' } }, items: [{ name: '' }] };

describe('<Form form={useForm()}> (react-native-web DOM)', () => {
  let form!: UseFormReturn<Values>;
  const onSubmit = jest.fn();
  const commits = { email: 0, city: 0 };

  function Host() {
    form = useForm<Values>({
      initialValues,
      validate: {
        // Declared out of document order: focus follows the document, not the rules.
        items: { name: isNotEmpty('Name the item') },
        user: { address: { city: isNotEmpty('City required') } },
        email: isEmail('Invalid email'),
      },
    });
    return (
      <Form form={form} onSubmit={onSubmit}>
        <Profiler id="email" onRender={() => commits.email++}>
          <Form.Field name="email" label="Email">
            <Form.Input />
          </Form.Field>
        </Profiler>
        <Profiler id="city" onRender={() => commits.city++}>
          <Form.Field name="user.address.city" label="City">
            <Form.Input />
          </Form.Field>
        </Profiler>
        <Form.Field name="items.0.name" label="Item">
          <Form.Input />
        </Form.Field>
        <Form.Submit>Send</Form.Submit>
      </Form>
    );
  }

  const submit = async () => {
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Send' }));
    });
  };

  beforeEach(() => {
    onSubmit.mockClear();
  });

  it('types into nested fields, re-rendering only the typed field, and submits the nested values', async () => {
    render(<Host />);
    const email = screen.getByRole('textbox', { name: 'Email' }) as HTMLInputElement;
    const city = screen.getByRole('textbox', { name: 'City' }) as HTMLInputElement;
    const before = { ...commits };

    fireEvent.change(city, { target: { value: 'Lisbon' } });
    expect(city.value).toBe('Lisbon');
    expect(commits.city).toBeGreaterThan(before.city);
    expect(commits.email).toBe(before.email);

    fireEvent.change(email, { target: { value: 'ada@example.com' } });
    fireEvent.change(screen.getByRole('textbox', { name: 'Item' }), { target: { value: 'first' } });
    await submit();
    expect(onSubmit).toHaveBeenCalledWith({
      email: 'ada@example.com',
      user: { address: { city: 'Lisbon' } },
      items: [{ name: 'first' }],
    });
  });

  it('shows each error once in its field frame and focuses the first invalid field in document order', async () => {
    render(<Host />);
    const email = screen.getByRole('textbox', { name: 'Email' });
    fireEvent.change(email, { target: { value: 'ada@example.com' } });

    await submit();
    expect(onSubmit).not.toHaveBeenCalled();
    const city = screen.getByRole('textbox', { name: 'City' });
    expect(document.activeElement).toBe(city);
    expect(city.getAttribute('aria-invalid')).toBe('true');
    expect(email.getAttribute('aria-invalid')).not.toBe('true');
    expect(screen.getAllByText('City required')).toHaveLength(1);
    expect(screen.getAllByText('Name the item')).toHaveLength(1);
    // Invalid: Form.Submit is disabled until the errors clear.
    expect(screen.getByRole('button', { name: 'Send' }).getAttribute('aria-disabled')).toBe('true');

    fireEvent.change(city, { target: { value: 'Lisbon' } });
    fireEvent.change(screen.getByRole('textbox', { name: 'Item' }), { target: { value: 'first' } });
    expect(screen.queryByText('City required')).toBeNull();
    expect(screen.getByRole('button', { name: 'Send' }).getAttribute('aria-disabled')).not.toBe('true');
  });

  it('resets the bound inputs', () => {
    render(<Host />);
    const city = screen.getByRole('textbox', { name: 'City' }) as HTMLInputElement;
    fireEvent.change(city, { target: { value: 'Lisbon' } });
    act(() => form.reset());
    expect(city.value).toBe('');
    expect(form.isDirty()).toBe(false);
  });
});
