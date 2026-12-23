import { act, renderHook } from '@testing-library/react-native';
import { validationRules } from '../../components/Input/validation';
import type { StandardSchemaV1 } from '../resolvers';
import { useForm } from '../useForm';
import { formRootRule, isEmail, isNotEmpty, matchesField, when } from '../validators';

interface Values {
  email: string;
  agree: boolean;
  age: number | undefined;
  role: string | null;
  user: { name: string; address: { city: string; zip: string } };
  users: { name: string; tags: string[] }[];
}

const initialValues: Values = {
  email: '',
  agree: false,
  age: undefined,
  role: null,
  user: { name: 'Ada', address: { city: 'London', zip: 'N1' } },
  users: [
    { name: 'a', tags: [] },
    { name: 'b', tags: [] },
    { name: 'c', tags: [] },
  ],
};

const setup = (options: Partial<Parameters<typeof useForm<Values>>[0]> = {}) =>
  renderHook(() => useForm<Values>({ initialValues, ...options }));

describe('useForm values', () => {
  it('starts from initialValues and writes nested paths with structural sharing', () => {
    const { result } = setup();
    const before = result.current.getValues();
    act(() => result.current.setFieldValue('user.address.city', 'Paris'));
    const after = result.current.getValues();
    expect(after.user.address.city).toBe('Paris');
    expect(after.user.address).not.toBe(before.user.address);
    expect(after.user).not.toBe(before.user);
    expect(after.users).toBe(before.users);
    expect(before.user.address.city).toBe('London');
  });

  it('writes list item paths and keeps sibling items', () => {
    const { result } = setup();
    const before = result.current.getValues();
    act(() => result.current.setFieldValue('users.1.name', 'z'));
    const after = result.current.getValues();
    expect(after.users[1].name).toBe('z');
    expect(after.users[0]).toBe(before.users[0]);
    expect(after.users[2]).toBe(before.users[2]);
    expect(after.user).toBe(before.user);
  });

  it('accepts an updater for setFieldValue and setValues', () => {
    const { result } = setup();
    act(() => result.current.setFieldValue('email', (previous) => `${previous}x`));
    expect(result.current.getValues().email).toBe('x');
    act(() => result.current.setValues((current) => ({ email: `${current.email}y`, agree: true })));
    expect(result.current.getValues()).toMatchObject({ email: 'xy', agree: true });
    expect(result.current.values.email).toBe('xy');
  });

  it('calls onValuesChange with the new and previous values', () => {
    const onValuesChange = jest.fn();
    const { result } = setup({ onValuesChange });
    act(() => result.current.setFieldValue('email', 'a'));
    expect(onValuesChange).toHaveBeenCalledTimes(1);
    expect(onValuesChange.mock.calls[0][0].email).toBe('a');
    expect(onValuesChange.mock.calls[0][1].email).toBe('');
    act(() => result.current.setFieldValue('email', 'a'));
    expect(onValuesChange).toHaveBeenCalledTimes(1);
  });

  it('reset restores the initial values and clears errors, touched and dirty', () => {
    const { result } = setup();
    act(() => {
      result.current.setFieldValue('email', 'a');
      result.current.setFieldError('email', 'Bad');
      result.current.setTouched({ email: true });
    });
    expect(result.current.isDirty()).toBe(true);
    act(() => result.current.reset());
    expect(result.current.getValues()).toBe(initialValues);
    expect(result.current.errors).toEqual({});
    expect(result.current.isTouched()).toBe(false);
    expect(result.current.isDirty()).toBe(false);
  });

  it('resetField restores one field only', () => {
    const { result } = setup();
    act(() => {
      result.current.setFieldValue('email', 'a');
      result.current.setFieldValue('user.name', 'Bob');
      result.current.setErrors({ email: 'Bad', 'user.name': 'Bad' });
      result.current.setTouched({ 'user.name': true });
    });
    act(() => result.current.resetField('user.name'));
    expect(result.current.getValues().user.name).toBe('Ada');
    expect(result.current.getValues().email).toBe('a');
    expect(result.current.errors).toEqual({ email: 'Bad' });
    expect(result.current.isTouched('user.name')).toBe(false);
  });

  it('initialize applies once and becomes the reset target', () => {
    const { result } = renderHook(() => useForm<{ name: string }>({ initialValues: { name: '' } }));
    expect(result.current.initialized).toBe(false);
    act(() => result.current.initialize({ name: 'loaded' }));
    act(() => result.current.initialize({ name: 'again' }));
    expect(result.current.initialized).toBe(true);
    expect(result.current.getValues().name).toBe('loaded');
    act(() => result.current.setFieldValue('name', 'edited'));
    act(() => result.current.reset());
    expect(result.current.getValues().name).toBe('loaded');
  });

  it('setInitialValues changes what reset restores and what dirty compares with', () => {
    const { result } = setup();
    act(() => result.current.setInitialValues({ ...initialValues, email: 'new' }));
    expect(result.current.isDirty('email')).toBe(true);
    act(() => result.current.reset());
    expect(result.current.getValues().email).toBe('new');
    expect(result.current.isDirty()).toBe(false);
  });

  it('applies transformValues to getTransformedValues and the submit handler', () => {
    const { result } = renderHook(() =>
      useForm({ initialValues: { first: 'A', last: 'B' }, transformValues: (values) => ({ full: `${values.first} ${values.last}` }) })
    );
    expect(result.current.getTransformedValues()).toEqual({ full: 'A B' });
    const handle = jest.fn();
    act(() => result.current.onSubmit(handle)());
    expect(handle).toHaveBeenCalledWith({ full: 'A B' }, undefined);
  });

  it('keeps method identities stable across renders', () => {
    const { result, rerender } = setup();
    const first = result.current;
    act(() => first.setFieldError('email', 'Bad'));
    rerender({});
    expect(result.current.setFieldValue).toBe(first.setFieldValue);
    expect(result.current.onSubmit).toBe(first.onSubmit);
    expect(result.current.getInputProps('email').onChangeText).toBe(first.getInputProps('email').onChangeText);
    expect(result.current.getInputProps('email').ref).toBe(first.getInputProps('email').ref);
    expect(result.current.getField('email')).toBe(first.getField('email'));
  });
});

describe('useForm dirty / touched', () => {
  it('derives dirty by comparing with the initial values, per path', () => {
    const { result } = setup();
    expect(result.current.isDirty()).toBe(false);
    act(() => result.current.setFieldValue('user.address.city', 'Paris'));
    expect(result.current.isDirty()).toBe(true);
    expect(result.current.isDirty('user')).toBe(true);
    expect(result.current.isDirty('user.address.city')).toBe(true);
    expect(result.current.isDirty('user.name')).toBe(false);
    expect(result.current.isDirty('email')).toBe(false);
    act(() => result.current.setFieldValue('user.address.city', 'London'));
    expect(result.current.isDirty()).toBe(false);
  });

  it('lets setDirty override, until the field is written again', () => {
    const { result } = setup();
    act(() => result.current.setDirty({ email: true }));
    expect(result.current.isDirty('email')).toBe(true);
    expect(result.current.isDirty()).toBe(true);
    act(() => result.current.setFieldValue('email', 'a'));
    act(() => result.current.setFieldValue('email', ''));
    expect(result.current.isDirty('email')).toBe(false);
  });

  it('resetDirty makes the current values the clean state', () => {
    const { result } = setup();
    act(() => result.current.setFieldValue('email', 'a'));
    act(() => result.current.resetDirty());
    expect(result.current.isDirty()).toBe(false);
    act(() => result.current.setFieldValue('email', ''));
    expect(result.current.isDirty('email')).toBe(true);
  });

  it('honours initialDirty, initialTouched and initialErrors', () => {
    const { result } = setup({ initialDirty: { email: true }, initialTouched: { email: true }, initialErrors: { email: 'Bad', agree: null } });
    expect(result.current.isDirty('email')).toBe(true);
    expect(result.current.isTouched('email')).toBe(true);
    expect(result.current.errors).toEqual({ email: 'Bad' });
  });

  it('marks a field touched on focus and blur, and reports parents as touched', () => {
    const { result } = setup();
    act(() => result.current.getInputProps('user.address.city').onFocus?.());
    expect(result.current.isTouched('user.address.city')).toBe(true);
    expect(result.current.isTouched('user')).toBe(true);
    expect(result.current.isTouched('email')).toBe(false);
    act(() => result.current.getInputProps('email', { withFocus: false }).onBlur());
    expect(result.current.isTouched('email')).toBe(true);
    act(() => result.current.resetTouched());
    expect(result.current.isTouched()).toBe(false);
  });
});

describe('useForm lists', () => {
  const withState = () => {
    const hook = setup();
    act(() => {
      hook.result.current.setErrors({ 'users.0.name': 'e0', 'users.1.name': 'e1', 'users.2.name': 'e2', email: 'keep' });
      hook.result.current.setTouched({ 'users.1.name': true, 'users.2.name': true });
      hook.result.current.setDirty({ 'users.2.name': true });
    });
    return hook;
  };
  const names = (form: ReturnType<typeof setup>['result']['current']) => form.getValues().users.map((user) => user.name);

  it('insertListItem appends by default and shifts state of later items when inserting', () => {
    const { result } = withState();
    act(() => result.current.insertListItem('users', { name: 'd', tags: [] }));
    expect(names(result.current)).toEqual(['a', 'b', 'c', 'd']);
    expect(result.current.errors['users.2.name']).toBe('e2');

    act(() => result.current.insertListItem('users', { name: 'n', tags: [] }, 1));
    expect(names(result.current)).toEqual(['a', 'n', 'b', 'c', 'd']);
    expect(result.current.errors).toEqual({ 'users.0.name': 'e0', 'users.2.name': 'e1', 'users.3.name': 'e2', email: 'keep' });
    expect(result.current.isTouched('users.1.name')).toBe(false);
    expect(result.current.isTouched('users.2.name')).toBe(true);
    expect(result.current.isTouched('users.3.name')).toBe(true);
    expect(result.current.isDirty('users.3.name')).toBe(true);
  });

  it('removeListItem drops the item state and shifts later items up', () => {
    const { result } = withState();
    act(() => result.current.removeListItem('users', 1));
    expect(names(result.current)).toEqual(['a', 'c']);
    expect(result.current.errors).toEqual({ 'users.0.name': 'e0', 'users.1.name': 'e2', email: 'keep' });
    expect(result.current.isTouched('users.1.name')).toBe(true);
    expect(result.current.isTouched('users.2.name')).toBe(false);
    expect(result.current.isDirty('users.1.name')).toBe(true);
  });

  it('reorderListItem moves state with the items, in both directions', () => {
    const { result } = withState();
    act(() => result.current.reorderListItem('users', { from: 0, to: 2 }));
    expect(names(result.current)).toEqual(['b', 'c', 'a']);
    expect(result.current.errors).toEqual({ 'users.2.name': 'e0', 'users.0.name': 'e1', 'users.1.name': 'e2', email: 'keep' });
    act(() => result.current.reorderListItem('users', { from: 2, to: 0 }));
    expect(names(result.current)).toEqual(['a', 'b', 'c']);
    expect(result.current.errors).toEqual({ 'users.0.name': 'e0', 'users.1.name': 'e1', 'users.2.name': 'e2', email: 'keep' });
    expect(result.current.isTouched('users.0.name')).toBe(false);
    expect(result.current.isTouched('users.1.name')).toBe(true);
  });

  it('replaceListItem swaps the item and clears its errors only', () => {
    const { result } = withState();
    act(() => result.current.replaceListItem('users', 1, { name: 'r', tags: [] }));
    expect(names(result.current)).toEqual(['a', 'r', 'c']);
    expect(result.current.errors).toEqual({ 'users.0.name': 'e0', 'users.2.name': 'e2', email: 'keep' });
  });

  it('works on nested lists and ignores out-of-range indices', () => {
    const { result } = setup();
    act(() => result.current.insertListItem('users.1.tags', 'x'));
    act(() => result.current.insertListItem('users.1.tags', 'y', 0));
    expect(result.current.getValues().users[1].tags).toEqual(['y', 'x']);
    const before = result.current.getValues();
    act(() => {
      result.current.removeListItem('users', 9);
      result.current.reorderListItem('users', { from: 0, to: 9 });
      result.current.replaceListItem('users', 9, { name: 'x', tags: [] });
    });
    expect(result.current.getValues()).toBe(before);
  });
});

describe('useForm validation', () => {
  const rules = {
    email: isEmail('Invalid email'),
    agree: isNotEmpty('Must agree'),
    user: { name: [validationRules.required('Name required'), validationRules.minLength(2, 'Name too short')], address: { city: isNotEmpty('City required') } },
    users: {
      [formRootRule]: (list: Values['users']) => (list.length > 3 ? 'Too many' : null),
      name: (value: string, _values: Values, path: string) => (value ? null : `${path} required`),
    },
  };

  it('validates a nested rules record synchronously and stores the errors', () => {
    const { result } = setup({ validate: rules });
    let outcome: unknown;
    act(() => {
      outcome = result.current.validate();
    });
    expect(outcome).toEqual({ hasErrors: true, errors: { email: 'Invalid email', agree: 'Must agree' } });
    expect(result.current.errors).toEqual({ email: 'Invalid email', agree: 'Must agree' });
  });

  it('applies a list record to every item, reports the item path, and runs the root rule', () => {
    const { result } = setup({ validate: rules });
    act(() => {
      result.current.setValues({ email: 'a@b.co', agree: true });
      result.current.setFieldValue('users.1.name', '');
      result.current.setFieldValue('user.name', 'A');
      result.current.setFieldValue('user.address.city', ' ');
      result.current.insertListItem('users', { name: 'd', tags: [] });
    });
    act(() => {
      result.current.validate();
    });
    expect(result.current.errors).toEqual({
      'user.name': 'Name too short',
      'user.address.city': 'City required',
      users: 'Too many',
      'users.1.name': 'users.1.name required',
    });
  });

  it('validateField checks one field, including list items and root rules', () => {
    const { result } = setup({ validate: rules });
    act(() => result.current.setFieldValue('users.2.name', ''));
    let outcome: unknown;
    act(() => {
      outcome = result.current.validateField('users.2.name');
    });
    expect(outcome).toEqual({ hasError: true, error: 'users.2.name required' });
    expect(result.current.errors).toEqual({ 'users.2.name': 'users.2.name required' });
    act(() => {
      outcome = result.current.validateField('users.0.name');
    });
    expect(outcome).toEqual({ hasError: false, error: null });
    act(() => {
      outcome = result.current.validateField('users');
    });
    expect(outcome).toEqual({ hasError: false, error: null });
    act(() => {
      outcome = result.current.validateField('user.name');
    });
    expect(outcome).toEqual({ hasError: false, error: null });
  });

  it('isValid does not store errors', () => {
    const { result } = setup({ validate: rules });
    expect(result.current.isValid()).toBe(false);
    expect(result.current.isValid('email')).toBe(false);
    expect(result.current.isValid('user.name')).toBe(true);
    expect(result.current.errors).toEqual({});
  });

  it('accepts a function returning all errors', () => {
    const { result } = setup({ validate: (values) => ({ email: values.email ? null : 'Required', 'user.name': null }) });
    let outcome: unknown;
    act(() => {
      outcome = result.current.validate();
    });
    expect(outcome).toEqual({ hasErrors: true, errors: { email: 'Required' } });
    act(() => {
      outcome = result.current.validateField('email');
    });
    expect(outcome).toEqual({ hasError: true, error: 'Required' });
  });

  it('returns a Promise when a rule is async, and stores the errors when it settles', async () => {
    const { result } = setup({
      validate: { email: async (value) => (value === 'taken@x.co' ? 'Taken' : null), agree: isNotEmpty('Must agree') },
    });
    act(() => result.current.setFieldValue('email', 'taken@x.co'));
    let pending: unknown;
    act(() => {
      pending = result.current.validate();
    });
    expect(pending).toBeInstanceOf(Promise);
    expect(result.current.errors).toEqual({});
    await act(async () => {
      expect(await pending).toEqual({ hasErrors: true, errors: { email: 'Taken', agree: 'Must agree' } });
    });
    expect(result.current.errors).toEqual({ email: 'Taken', agree: 'Must agree' });
    await expect(result.current.isValid('email')).resolves.toBe(false);
  });

  it('drops an async field result that an edit or reset has made stale', async () => {
    let release: (error: string | null) => void = () => undefined;
    const { result } = setup({
      validate: { email: () => new Promise<string | null>((done) => { release = done; }) },
    });
    let pending: unknown;
    act(() => {
      pending = result.current.validateField('email');
    });
    act(() => result.current.setFieldValue('email', 'newer'));
    await act(async () => {
      release('Stale');
      await pending;
    });
    expect(result.current.errors).toEqual({});

    act(() => {
      pending = result.current.validate();
    });
    act(() => result.current.reset());
    await act(async () => {
      release('Stale');
      await pending;
    });
    expect(result.current.errors).toEqual({});
  });

  it('validateInputOnChange validates on every change; a path list limits it', () => {
    const all = setup({ validate: rules, validateInputOnChange: true });
    act(() => all.result.current.setFieldValue('email', 'x'));
    expect(all.result.current.errors).toEqual({ email: 'Invalid email' });
    act(() => all.result.current.setFieldValue('email', 'x@y.co'));
    expect(all.result.current.errors).toEqual({});

    const some = setup({ validate: rules, validateInputOnChange: ['users.*.name'] });
    act(() => some.result.current.setFieldValue('email', 'x'));
    expect(some.result.current.errors).toEqual({});
    act(() => some.result.current.setFieldValue('users.2.name', ''));
    expect(some.result.current.errors).toEqual({ 'users.2.name': 'users.2.name required' });
  });

  it('validateInputOnBlur validates when the input blurs', () => {
    const { result } = setup({ validate: rules, validateInputOnBlur: ['email'] });
    act(() => result.current.getInputProps('email').onBlur());
    expect(result.current.errors).toEqual({ email: 'Invalid email' });
    act(() => result.current.getInputProps('agree', { type: 'checkbox' }).onBlur());
    expect(result.current.errors).toEqual({ email: 'Invalid email' });
  });

  it('clears a field error when the field changes, unless clearInputErrorOnChange is false', () => {
    const clearing = setup();
    act(() => clearing.result.current.setErrors({ email: 'Bad', agree: 'Bad' }));
    act(() => clearing.result.current.setFieldValue('email', 'a'));
    expect(clearing.result.current.errors).toEqual({ agree: 'Bad' });

    const keeping = setup({ clearInputErrorOnChange: false });
    act(() => keeping.result.current.setErrors({ email: 'Bad' }));
    act(() => keeping.result.current.setFieldValue('email', 'a'));
    expect(keeping.result.current.errors).toEqual({ email: 'Bad' });
  });

  it('supports when() and matchesField in a rules record', () => {
    const { result } = renderHook(() =>
      useForm({
        initialValues: { business: false, company: '', password: 'a', confirm: 'b' },
        validate: {
          company: when((values) => values.business, isNotEmpty('Company required')),
          confirm: matchesField('password', 'Mismatch'),
        },
      })
    );
    act(() => {
      result.current.validate();
    });
    expect(result.current.errors).toEqual({ confirm: 'Mismatch' });
    act(() => result.current.setValues({ business: true, confirm: 'a' }));
    act(() => {
      result.current.validate();
    });
    expect(result.current.errors).toEqual({ company: 'Company required' });
  });

  it('accepts a Standard Schema directly as validate', async () => {
    const schema: StandardSchemaV1<Values> = {
      '~standard': {
        version: 1,
        vendor: 'test',
        validate: (input) => {
          const value = input as Values;
          const issues = [];
          if (!value.email) issues.push({ message: 'Email required', path: ['email'] });
          if (!value.users[1].name) issues.push({ message: 'Name required', path: ['users', 1, { key: 'name' }] });
          return issues.length ? { issues } : { value };
        },
      },
    };
    const { result } = setup({ validate: schema });
    act(() => result.current.setFieldValue('users.1.name', ''));
    act(() => {
      result.current.validate();
    });
    expect(result.current.errors).toEqual({ email: 'Email required', 'users.1.name': 'Name required' });
    expect(result.current.isValid('users.1.name')).toBe(false);
    expect(result.current.isValid('users.0.name')).toBe(true);
  });
});

describe('useForm submit', () => {
  it('calls handleValid with the values, or handleInvalid with the errors', () => {
    const valid = jest.fn();
    const invalid = jest.fn();
    const { result } = setup({ validate: { email: isNotEmpty('Required') } });
    act(() => result.current.onSubmit(valid, invalid)());
    expect(valid).not.toHaveBeenCalled();
    expect(invalid).toHaveBeenCalledWith({ email: 'Required' }, result.current.getValues(), undefined);
    expect(result.current.errors).toEqual({ email: 'Required' });

    act(() => result.current.setFieldValue('email', 'a'));
    act(() => result.current.onSubmit(valid, invalid)());
    expect(valid).toHaveBeenCalledWith(result.current.getValues(), undefined);
    expect(result.current.submitting).toBe(false);
  });

  it('prevents the default of a web event and passes the event on', () => {
    const event = { preventDefault: jest.fn() };
    const valid = jest.fn();
    const { result } = setup();
    act(() => result.current.onSubmit(valid)(event));
    expect(event.preventDefault).toHaveBeenCalledTimes(1);
    expect(valid).toHaveBeenCalledWith(result.current.getValues(), event);
    const resetEvent = { preventDefault: jest.fn() };
    act(() => result.current.onReset(resetEvent));
    expect(resetEvent.preventDefault).toHaveBeenCalledTimes(1);
  });

  it('is submitting while an async handler is pending and ignores a second press', async () => {
    let finish: () => void = () => undefined;
    const valid = jest.fn(() => new Promise<void>((done) => { finish = done; }));
    const { result } = setup();
    const submit = result.current.onSubmit(valid);
    act(() => submit());
    expect(result.current.submitting).toBe(true);
    act(() => submit());
    expect(valid).toHaveBeenCalledTimes(1);
    await act(async () => {
      finish();
      await Promise.resolve();
    });
    expect(result.current.submitting).toBe(false);
    act(() => result.current.setSubmitting(true));
    expect(result.current.submitting).toBe(true);
  });

  it('awaits async validation before calling a handler', async () => {
    const valid = jest.fn();
    const invalid = jest.fn();
    const { result } = setup({ validate: { email: async (value) => (value ? null : 'Required') } });
    await act(async () => {
      result.current.onSubmit(valid, invalid)();
      expect(result.current.submitting).toBe(true);
    });
    expect(invalid).toHaveBeenCalledWith({ email: 'Required' }, expect.anything(), undefined);
    expect(valid).not.toHaveBeenCalled();
    expect(result.current.submitting).toBe(false);
  });
});

describe('useForm input bindings', () => {
  it('binds text inputs with value + onChangeText + onChange (raw value or event)', () => {
    const { result } = setup();
    const props = result.current.getInputProps('email');
    expect(props.value).toBe('');
    act(() => props.onChangeText('a'));
    expect(result.current.getValues().email).toBe('a');
    act(() => props.onChange('b'));
    expect(result.current.getValues().email).toBe('b');
    act(() => props.onChange({ nativeEvent: { text: 'c' } }));
    expect(result.current.getValues().email).toBe('c');
    act(() => props.onChange({ target: { value: 'd' } }));
    expect(result.current.getValues().email).toBe('d');
    expect(result.current.getInputProps('email').value).toBe('d');
  });

  it("gives text inputs '' for null / undefined values", () => {
    const { result } = setup();
    expect(result.current.getInputProps('role').value).toBe('');
    expect(result.current.getInputProps('not.there').value).toBe('');
  });

  it('binds checkbox / switch with checked + onChange', () => {
    const { result } = setup();
    const props = result.current.getInputProps('agree', { type: 'checkbox' });
    expect(props.checked).toBe(false);
    expect('value' in props).toBe(false);
    expect('onChangeText' in props).toBe(false);
    act(() => props.onChange(true));
    expect(result.current.getInputProps('agree', { type: 'switch' }).checked).toBe(true);
    act(() => props.onChange({ target: { checked: false } }));
    expect(result.current.getValues().agree).toBe(false);
    act(() => props.onChange({ nativeEvent: { value: true } }));
    expect(result.current.getValues().agree).toBe(true);
  });

  it('binds select with the raw value, including null', () => {
    const { result } = setup();
    const props = result.current.getInputProps('role', { type: 'select' });
    expect(props.value).toBeNull();
    expect('onChangeText' in props).toBe(false);
    act(() => props.onChange('admin'));
    expect(result.current.getValues().role).toBe('admin');
    act(() => props.onChange(null));
    expect(result.current.getValues().role).toBeNull();
  });

  it('binds number inputs, coercing text to a number or undefined', () => {
    const { result } = setup();
    const props = result.current.getInputProps('age', { type: 'number' });
    expect(props.value).toBeUndefined();
    act(() => props.onChange(30));
    expect(result.current.getValues().age).toBe(30);
    act(() => (props.onChange as (value: unknown) => void)('41'));
    expect(result.current.getValues().age).toBe(41);
    act(() => (props.onChange as (value: unknown) => void)(''));
    expect(result.current.getValues().age).toBeUndefined();
  });

  it('includes the error and focus handler unless switched off', () => {
    const { result } = setup({ initialErrors: { email: 'Bad' } });
    expect(result.current.getInputProps('email').error).toBe('Bad');
    const bare = result.current.getInputProps('email', { withError: false, withFocus: false });
    expect('error' in bare).toBe(false);
    expect('onFocus' in bare).toBe(false);
  });

  it('merges enhanceGetInputProps', () => {
    const { result } = setup({
      enhanceGetInputProps: ({ field, form, inputProps }) => ({
        disabled: form.submitting,
        testID: `field-${field}`,
        hasValue: 'value' in inputProps,
      }),
    });
    expect(result.current.getInputProps('email')).toMatchObject({ disabled: false, testID: 'field-email', hasValue: true });
  });

  it('getField returns a live handle', () => {
    const { result } = setup({ validate: { email: isEmail('Invalid') } });
    const field = result.current.getField('user.address.city');
    expect(field.path).toBe('user.address.city');
    expect(field.value).toBe('London');
    act(() => field.setValue('Paris'));
    expect(field.getValue()).toBe('Paris');
    expect(field.isDirty()).toBe(true);
    expect(field.getInputProps().value).toBe('Paris');
    act(() => field.setError('Bad'));
    expect(field.error).toBe('Bad');
    act(() => field.clearError());
    expect(field.error).toBeUndefined();
    act(() => field.reset());
    expect(field.value).toBe('London');
    const email = result.current.getField('email');
    act(() => {
      email.validate();
    });
    expect(email.error).toBe('Invalid');
  });

  it('focusInput focuses the node registered through the binding ref', () => {
    const { result } = setup();
    const node = { focus: jest.fn() };
    expect(result.current.focusInput('email')).toBe(false);
    act(() => result.current.getInputProps('email').ref(node));
    expect(result.current.getInputNode('email')).toBe(node);
    expect(result.current.focusInput('email')).toBe(true);
    expect(node.focus).toHaveBeenCalledTimes(1);
    act(() => result.current.getInputProps('email').ref(null));
    expect(result.current.getInputNode('email')).toBeNull();
    expect(result.current.focusInput('email')).toBe(false);
  });

  it('focuses the first invalid field from the invalid handler', () => {
    const { result } = setup({ validate: { email: isNotEmpty('Required'), user: { name: isNotEmpty('Required') } } });
    const email = { focus: jest.fn() };
    const name = { focus: jest.fn() };
    act(() => {
      result.current.getInputProps('email').ref(email);
      result.current.getInputProps('user.name').ref(name);
      result.current.setFieldValue('user.name', '');
      result.current.setFieldValue('email', 'ok');
    });
    act(() => result.current.onSubmit(undefined, (errors) => result.current.focusInput(Object.keys(errors)[0]))());
    expect(name.focus).toHaveBeenCalledTimes(1);
    expect(email.focus).not.toHaveBeenCalled();
  });
});

describe('useForm watch / subscribe', () => {
  it('watch reports changes at a path without needing a render, and unsubscribes', () => {
    const { result } = setup();
    const callback = jest.fn();
    const stop = result.current.watch('user.address.city', callback);
    act(() => result.current.setFieldValue('user.address.city', 'Paris'));
    expect(callback).toHaveBeenCalledWith({ previousValue: 'London', value: 'Paris', touched: false, dirty: true });
    act(() => result.current.setFieldValue('email', 'x'));
    expect(callback).toHaveBeenCalledTimes(1);
    act(() => result.current.setFieldValue('user.address.city', 'Rome', { forceUpdate: false }));
    expect(callback).toHaveBeenCalledTimes(2);
    stop();
    act(() => result.current.setFieldValue('user.address.city', 'Oslo'));
    expect(callback).toHaveBeenCalledTimes(2);
  });

  it('watching a parent path hears changes to its children', () => {
    const { result } = setup();
    const callback = jest.fn();
    result.current.watch('user', callback);
    act(() => result.current.setFieldValue('user.name', 'Bob'));
    expect(callback).toHaveBeenCalledTimes(1);
    expect(callback.mock.calls[0][0].value.name).toBe('Bob');
  });

  it('subscribe filters by path and kind', () => {
    const { result } = setup();
    const listener = jest.fn();
    const stop = result.current.subscribe(listener, { path: 'email', kinds: ['errors'] });
    act(() => result.current.setFieldValue('email', 'x'));
    act(() => result.current.setFieldError('agree', 'Bad'));
    expect(listener).not.toHaveBeenCalled();
    act(() => result.current.setFieldError('email', 'Bad'));
    expect(listener).toHaveBeenCalledWith({ kind: 'errors', paths: ['email'] });
    stop();
  });
});
