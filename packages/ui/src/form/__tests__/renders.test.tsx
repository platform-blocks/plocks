import React from 'react';
import { TextInput } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { createFormContext } from '../context';
import { FormField } from '../FormField';
import { useDirty, useFormErrors, useFormField, useSubmitting, useTouched, useWatchValue } from '../hooks';
import type { UseFormReturn } from '../types';
import { useForm } from '../useForm';
import { isNotEmpty } from '../validators';

interface Values {
  email: string;
  name: string;
  users: { name: string }[];
}
const initialValues: Values = { email: '', name: '', users: [{ name: 'a' }, { name: 'b' }] };

describe('uncontrolled render isolation', () => {
  it('typing in a FormField re-renders that field only: not the host, not other fields', () => {
    const renders = { host: 0, email: 0, name: 0, item0: 0, item1: 0 };
    let form!: UseFormReturn<Values>;

    function Host() {
      form = useForm<Values>({ initialValues });
      renders.host++;
      return (
        <>
          <FormField form={form} name="email">
            {(field) => {
              renders.email++;
              return <TextInput testID="email" value={field.inputProps.value} onChangeText={field.inputProps.onChangeText} />;
            }}
          </FormField>
          <FormField form={form} name="name">
            {(field) => {
              renders.name++;
              return <TextInput testID="name" value={field.inputProps.value} onChangeText={field.inputProps.onChangeText} onBlur={field.inputProps.onBlur} ref={field.inputProps.ref} />;
            }}
          </FormField>
          <FormField form={form} name="users.0.name">
            {(field) => {
              renders.item0++;
              return <TextInput testID="item0" value={field.value} onChangeText={field.inputProps.onChangeText} />;
            }}
          </FormField>
          <FormField form={form} name="users.1.name">
            {(field) => {
              renders.item1++;
              return <TextInput testID="item1" value={field.value} onChangeText={field.inputProps.onChangeText} />;
            }}
          </FormField>
        </>
      );
    }

    render(<Host />);
    expect(renders).toEqual({ host: 1, email: 1, name: 1, item0: 1, item1: 1 });

    fireEvent.changeText(screen.getByTestId('email'), 'a');
    fireEvent.changeText(screen.getByTestId('email'), 'ab');
    expect(screen.getByTestId('email').props.value).toBe('ab');
    expect(form.getValues().email).toBe('ab');
    expect(renders).toEqual({ host: 1, email: 3, name: 1, item0: 1, item1: 1 });

    fireEvent.changeText(screen.getByTestId('item1'), 'z');
    expect(screen.getByTestId('item1').props.value).toBe('z');
    expect(renders).toEqual({ host: 1, email: 3, name: 1, item0: 1, item1: 2 });

    // A programmatic write reaches the bound input too.
    act(() => form.setFieldValue('name', 'set'));
    expect(screen.getByTestId('name').props.value).toBe('set');
    expect(renders).toEqual({ host: 1, email: 3, name: 2, item0: 1, item1: 2 });

    // A silent write does not re-render.
    act(() => form.setFieldValue('name', 'quiet', { forceUpdate: false }));
    expect(renders.name).toBe(2);
    expect(form.getValues().name).toBe('quiet');
  });

  it('reset and list changes reach every affected field', () => {
    let form!: UseFormReturn<Values>;
    function Host() {
      form = useForm<Values>({ initialValues });
      return (
        <>
          <FormField form={form} name="email">{(field) => <TextInput testID="email" value={field.value} />}</FormField>
          <FormField form={form} name="users.0.name">{(field) => <TextInput testID="item0" value={field.value} />}</FormField>
        </>
      );
    }
    render(<Host />);
    act(() => form.setFieldValue('email', 'x'));
    act(() => form.removeListItem('users', 0));
    expect(screen.getByTestId('item0').props.value).toBe('b');
    act(() => form.reset());
    expect(screen.getByTestId('email').props.value).toBe('');
    expect(screen.getByTestId('item0').props.value).toBe('a');
  });

  it('a field shows its own error; the host re-renders for errors but not for values', () => {
    const renders = { host: 0, email: 0, name: 0 };
    let form!: UseFormReturn<Values>;
    function Host() {
      form = useForm<Values>({ initialValues, validate: { email: isNotEmpty('Required') } });
      renders.host++;
      return (
        <>
          <FormField form={form} name="email">
            {(field) => {
              renders.email++;
              return <TextInput testID="email" value={field.value} accessibilityHint={String(field.error ?? '')} />;
            }}
          </FormField>
          <FormField form={form} name="name">
            {(field) => {
              renders.name++;
              return <TextInput testID="name" value={field.value} />;
            }}
          </FormField>
        </>
      );
    }
    render(<Host />);
    act(() => {
      form.validate();
    });
    expect(screen.getByTestId('email').props.accessibilityHint).toBe('Required');
    expect(form.errors).toEqual({ email: 'Required' });
    // Errors are reactive on the form object, so the host (and what it renders) follows them.
    expect(renders).toEqual({ host: 2, email: 2, name: 2 });
    act(() => form.setFieldValue('name', 'typed'));
    expect(renders).toEqual({ host: 2, email: 2, name: 3 });
  });

  it('spreading form.getInputProps in the host keeps the input in sync (the host follows that field only)', () => {
    let hostRenders = 0;
    let form!: UseFormReturn<Values>;
    function Host() {
      form = useForm<Values>({ initialValues });
      hostRenders++;
      const { value, onChangeText } = form.getInputProps('email');
      return (
        <>
          <TextInput testID="email" value={value} onChangeText={onChangeText} />
          <FormField form={form} name="name">{(field) => <TextInput testID="name" value={field.value} onChangeText={field.inputProps.onChangeText} />}</FormField>
        </>
      );
    }
    render(<Host />);
    fireEvent.changeText(screen.getByTestId('email'), 'typed');
    expect(screen.getByTestId('email').props.value).toBe('typed');
    expect(hostRenders).toBe(2);
    fireEvent.changeText(screen.getByTestId('name'), 'other');
    expect(screen.getByTestId('name').props.value).toBe('other');
    expect(hostRenders).toBe(2);
  });

  it('the subscription hooks re-render only for what they read', () => {
    const renders = { value: 0, dirty: 0, touched: 0, errors: 0, submitting: 0, field: 0 };
    const seen: Record<string, unknown> = {};
    let form!: UseFormReturn<Values>;
    const Value = React.memo(function Value() { renders.value++; seen.value = useWatchValue(form, 'email'); return null; });
    const Dirty = React.memo(function Dirty() { renders.dirty++; seen.dirty = useDirty(form); return null; });
    const Touched = React.memo(function Touched() { renders.touched++; seen.touched = useTouched(form, 'email'); return null; });
    const Errors = React.memo(function Errors() { renders.errors++; seen.errors = useFormErrors(form); return null; });
    const Submitting = React.memo(function Submitting() { renders.submitting++; seen.submitting = useSubmitting(form); return null; });
    const Field = React.memo(function Field() { renders.field++; seen.field = useFormField(form, 'name'); return null; });
    function Host() {
      form = useForm<Values>({ initialValues });
      return (<><Value /><Dirty /><Touched /><Errors /><Submitting /><Field /></>);
    }
    render(<Host />);

    act(() => form.setFieldValue('email', 'a'));
    expect(seen.value).toBe('a');
    expect(seen.dirty).toBe(true);
    expect(renders).toEqual({ value: 2, dirty: 2, touched: 1, errors: 1, submitting: 1, field: 1 });

    act(() => form.setFieldValue('email', 'ab'));
    expect(renders).toEqual({ value: 3, dirty: 2, touched: 1, errors: 1, submitting: 1, field: 1 });

    act(() => form.getInputProps('email').onBlur());
    expect(seen.touched).toBe(true);
    act(() => form.setFieldError('name', 'Bad'));
    expect(seen.errors).toEqual({ name: 'Bad' });
    expect((seen.field as { error: unknown }).error).toBe('Bad');
    act(() => form.setSubmitting(true));
    expect(seen.submitting).toBe(true);
    expect(renders).toEqual({ value: 3, dirty: 2, touched: 2, errors: 2, submitting: 2, field: 2 });
  });
});

describe('controlled mode', () => {
  it('re-renders the host on every change and exposes reactive values', () => {
    let hostRenders = 0;
    let form!: UseFormReturn<Values>;
    function Host() {
      form = useForm<Values>({ mode: 'controlled', initialValues });
      hostRenders++;
      return <TextInput testID="email" value={form.values.email} onChangeText={form.getInputProps('email').onChangeText} />;
    }
    render(<Host />);
    fireEvent.changeText(screen.getByTestId('email'), 'a');
    expect(screen.getByTestId('email').props.value).toBe('a');
    act(() => form.setFieldValue('name', 'n'));
    expect(hostRenders).toBe(3);
  });
});

describe('createFormContext', () => {
  it('shares the form with descendants and throws outside the provider', () => {
    const [FormProvider, useFormContext, useContextForm] = createFormContext<Values>();
    let form!: UseFormReturn<Values>;
    const Child = () => {
      const shared = useFormContext();
      return (
        <FormField form={shared} name="email">{(field) => <TextInput testID="email" value={field.value} onChangeText={field.inputProps.onChangeText} />}</FormField>
      );
    };
    function Host() {
      form = useContextForm({ initialValues });
      return <FormProvider form={form}><Child /></FormProvider>;
    }
    render(<Host />);
    fireEvent.changeText(screen.getByTestId('email'), 'shared');
    expect(form.getValues().email).toBe('shared');
    expect(screen.getByTestId('email').props.value).toBe('shared');

    const spy = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() => render(<Child />)).toThrow('useFormContext must be used within its FormProvider');
    spy.mockRestore();
  });
});
