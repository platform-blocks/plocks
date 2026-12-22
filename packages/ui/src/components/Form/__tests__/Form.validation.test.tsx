import React from 'react';
import { act, render } from '@testing-library/react-native';
import { FormProvider, useFormContext, useInputBinding } from '../FormContext';
import type { FormContextValue, ValidationSchema } from '../types';

function setup(validateOnChange = true) {
  let form!: FormContextValue;
  const pending = new Map<string, (valid: boolean) => void>();
  const schema: ValidationSchema = { name: [{ type: 'custom', message: 'Unavailable',
    validator: (value) => new Promise<boolean>(resolve => pending.set(String(value), resolve)) }] };
  const onSubmit = jest.fn();
  function Capture() { form = useFormContext(); return null; }
  const view = render(<FormProvider validateOnChange={validateOnChange} initialValues={{ name: '' }} validationSchema={schema} onSubmit={onSubmit}><Capture /></FormProvider>);
  return { get form() { return form; }, pending, onSubmit, ...view };
}

it('retains field handlers across sibling edits and rebinds when the name changes', () => {
  let form!: FormContextValue;
  let binding!: NonNullable<ReturnType<typeof useInputBinding>>;
  function Capture({ name }: { name: string }) {
    form = useFormContext();
    binding = useInputBinding(name)!;
    return null;
  }
  const fields = (name: string) => (
    <FormProvider validateOnChange={false}><Capture name={name} /></FormProvider>
  );
  const view = render(fields('city'));
  const { onChangeText, onBlur } = binding;
  act(() => form.setFieldValue('zip', '85001'));
  expect(binding.onChangeText).toBe(onChangeText);
  expect(binding.onBlur).toBe(onBlur);
  view.rerender(fields('zip'));
  act(() => binding.onChangeText('85002'));
  expect(form.values).toEqual({ zip: '85002' });
});

it('ignores an older response after the latest value validates', async () => {
  const state = setup();
  act(() => state.form.setFieldValue('name', 'old'));
  act(() => state.form.setFieldValue('name', 'new'));
  await act(async () => state.pending.get('new')!(true));
  await act(async () => state.pending.get('old')!(false));
  expect(state.form.values.name).toBe('new');
  expect(state.form.errors.name).toBe('');
});

it('reset invalidates pending change validation', async () => {
  const state = setup();
  act(() => state.form.setFieldValue('name', 'old'));
  act(() => state.form.resetForm());
  await act(async () => state.pending.get('old')!(false));
  expect(state.form.errors).toEqual({});
  expect(state.form.values.name).toBe('');
});

it('does not submit a value changed while validation was pending', async () => {
  const state = setup();
  let submit!: Promise<void>;
  act(() => { submit = state.form.submitForm(); });
  act(() => state.form.setFieldValue('name', 'new'));
  await act(async () => { state.pending.get('')!(true); await submit; });
  expect(state.onSubmit).not.toHaveBeenCalled();
  expect(state.form.isSubmitting).toBe(false);
});

it('deduplicates submission in the same event', async () => {
  const state = setup();
  let first!: Promise<void>;
  let second!: Promise<void>;
  act(() => { first = state.form.submitForm(); second = state.form.submitForm(); });
  await act(async () => { state.pending.get('')!(true); await Promise.all([first, second]); });
  expect(state.onSubmit).toHaveBeenCalledTimes(1);
});

// Type regressions: values and field names are linked, not independent strings.
function TypedFields() {
  const form = useFormContext<{ email: string; age: number }>();
  form.setFieldValue('age', 42);
  // @ts-expect-error wrong value type
  form.setFieldValue('age', '42');
  // @ts-expect-error misspelled field name
  form.getFieldProps('emial');
  return null;
}
void TypedFields;

it('invalidates pending blur validation even when validation on change is disabled', async () => {
  const state = setup(false);
  act(() => state.form.getFieldProps('name').onBlur());
  act(() => state.form.setFieldValue('name', 'new'));
  await act(async () => state.pending.get('')!(false));
  expect(state.form.errors.name).toBeUndefined();
});
