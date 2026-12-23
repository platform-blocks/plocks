import { TextInput, View } from 'react-native';
import { act, render } from '@testing-library/react';
import { FormField } from '../FormField';
import type { UseFormReturn } from '../types';
import { useForm } from '../useForm';
import { isNotEmpty } from '../validators';

interface Values {
  first: string;
  second: string;
}

describe('useForm focusInput (web)', () => {
  let form!: UseFormReturn<Values>;

  function Host() {
    form = useForm<Values>({
      initialValues: { first: 'ok', second: '' },
      validate: { first: isNotEmpty('Required'), second: isNotEmpty('Required') },
    });
    return (
      <>
        <FormField form={form} name="first">
          {(field) => <TextInput testID="first" ref={field.inputProps.ref} value={field.value} onChangeText={field.inputProps.onChangeText} />}
        </FormField>
        <FormField form={form} name="second">
          {(field) => (
            // The ref lands on a wrapper: the first focusable inside it gets focus.
            <View ref={field.inputProps.ref}>
              <TextInput testID="second" value={field.value} onChangeText={field.inputProps.onChangeText} />
            </View>
          )}
        </FormField>
      </>
    );
  }

  it('focuses the registered input element', () => {
    const view = render(<Host />);
    expect(form.focusInput('first')).toBe(true);
    expect(document.activeElement).toBe(view.getByTestId('first'));
  });

  it('focuses the first focusable element inside a registered wrapper', () => {
    const view = render(<Host />);
    expect(form.focusInput('second')).toBe(true);
    expect(document.activeElement).toBe(view.getByTestId('second'));
  });

  it('focuses the first invalid field on submit and prevents the form event default', () => {
    const view = render(<Host />);
    const event = new Event('submit', { cancelable: true });
    act(() => form.onSubmit(undefined, (errors) => form.focusInput(Object.keys(errors)[0]))(event));
    expect(event.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(view.getByTestId('second'));
  });
});
