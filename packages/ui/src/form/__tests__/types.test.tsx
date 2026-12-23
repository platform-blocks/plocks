import React from 'react';
import { renderHook } from '@testing-library/react-native';
import { Button } from '../../components/Button';
import { Checkbox } from '../../components/Checkbox';
import { Input } from '../../components/Input';
import { validationRules } from '../../components/Input/validation';
import { NumberInput } from '../../components/NumberInput';
import { Select } from '../../components/Select';
import { Switch } from '../../components/Switch';
import { FormField } from '../FormField';
import type { Path, PathValue } from '../paths';
import type { UseFormReturn } from '../types';
import { useForm } from '../useForm';
import { isEmail, isNotEmpty, when } from '../validators';

interface Values {
  email: string;
  agree: boolean;
  age: number | undefined;
  role: string | null;
  user: { name: string; address: { city: string } };
  users: { name: string; tags: string[] }[];
}

type Expect<T extends true> = T;
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;

// Compile-time checks (type-checked by `tsc -p tsconfig.test.json`).
export type PathChecks = [
  Expect<Equal<PathValue<Values, 'email'>, string>>,
  Expect<Equal<PathValue<Values, 'user.address.city'>, string>>,
  Expect<Equal<PathValue<Values, 'users.1.name'>, string>>,
  Expect<Equal<PathValue<Values, 'users.0.tags.2'>, string>>,
  Expect<Equal<PathValue<Values, 'age'>, number | undefined>>,
  Expect<Equal<PathValue<Values, 'nope'>, unknown>>,
  Expect<'user.address.city' extends Path<Values> ? true : false>,
  Expect<`users.${number}.name` extends Path<Values> ? true : false>,
  Expect<'user.nope' extends Path<Values> ? false : true>,
];

/** Never rendered: only has to compile. */
export function TypeFixture({ form }: { form: UseFormReturn<Values> }) {
  const city: string = form.getInputProps('user.address.city').value;
  const checked: boolean = form.getInputProps('agree', { type: 'switch' }).checked;
  const age: number | undefined = form.getInputProps('age', { type: 'number' }).value;
  form.setFieldValue('users.0.name', 'x');
  form.setFieldValue('age', (previous) => (previous ?? 0) + 1);
  // @ts-expect-error a string field does not take a number
  form.setFieldValue('email', 1);
  // @ts-expect-error text bindings have no `checked`
  void form.getInputProps('email').checked;
  return (
    <>
      <Input {...form.getInputProps('email')} />
      <Input {...form.getInputProps('users.0.name')} />
      <Checkbox {...form.getInputProps('agree', { type: 'checkbox' })} />
      <Switch {...form.getInputProps('agree', { type: 'switch' })} />
      <NumberInput {...form.getInputProps('age', { type: 'number' })} />
      <Select options={[]} {...form.getInputProps('role', { type: 'select' })} />
      <FormField form={form} name="user.name">
        {(field) => <Input {...field.inputProps} label={field.value.toUpperCase()} />}
      </FormField>
      <FormField form={form} name="agree" type="checkbox">
        {(field) => <Checkbox {...field.inputProps} />}
      </FormField>
      <Button onPress={form.onSubmit((values) => void values.email)}>{city + String(checked) + String(age)}</Button>
      <Button onPress={form.onReset}>Reset</Button>
    </>
  );
}

describe('useForm types', () => {
  it('infers values and rule parameters from initialValues', () => {
    const { result } = renderHook(() =>
      useForm({
        initialValues: { email: '', business: false, company: '', team: [{ name: '' }] },
        validate: {
          email: [validationRules.required(), validationRules.email()],
          company: when((values) => values.business, isNotEmpty('Required')),
          team: { name: (value, values) => (value.length > values.team.length ? null : 'Short') },
        },
        transformValues: (values) => ({ count: values.team.length }),
      })
    );
    const transformed: { count: number } = result.current.getTransformedValues();
    expect(transformed).toEqual({ count: 1 });
    const email: string = result.current.getValues().email;
    expect(email).toBe('');
  });

  it('accepts built-in validators for typed fields', () => {
    const { result } = renderHook(() =>
      useForm<Values>({ validate: { email: isEmail(), user: { address: { city: isNotEmpty() } }, users: { name: isNotEmpty() } } })
    );
    expect(result.current.mode).toBe('uncontrolled');
  });
});
