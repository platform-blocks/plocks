import React, { Profiler } from 'react';
import { AccessibilityInfo } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { useFormField, useWatchValue } from '../../../form/hooks';
import type { UseFormOptions, UseFormReturn } from '../../../form/types';
import { useForm } from '../../../form/useForm';
import { isEmail, isNotEmpty } from '../../../form/validators';
import { Input } from '../../Input';
import { validationRules } from '../../Input/validation';
import { Text } from '../../Text';
import { Form, useFormContext } from '..';
import type { FormContextValue } from '..';

interface Values {
  email: string;
  user: { name: string; address: { city: string } };
  items: { name: string }[];
}

const initialValues: Values = {
  email: '',
  user: { name: '', address: { city: '' } },
  items: [{ name: 'one' }],
};

function setup(options: Partial<UseFormOptions<Values>> = {}, children?: React.ReactNode) {
  let form!: UseFormReturn<Values>;
  let context!: FormContextValue<Values>;
  const onSubmit = jest.fn();
  function Capture() {
    context = useFormContext<Values>();
    return null;
  }
  function Host() {
    form = useForm<Values>({ initialValues, ...options });
    return (
      <Form form={form} onSubmit={onSubmit}>
        <Capture />
        {children ?? (
          <>
            <Form.Field name="email">
              <Form.Input placeholder="email" />
            </Form.Field>
            <Form.Field name="user.address.city">
              <Form.Input placeholder="city" />
            </Form.Field>
            <Form.Input name="items.0.name" placeholder="item" />
          </>
        )}
        <Form.Submit>Save</Form.Submit>
      </Form>
    );
  }
  const view = render(<Host />);
  return {
    get form() {
      return form;
    },
    get context() {
      return context;
    },
    onSubmit,
    ...view,
  };
}

const press = async (label: string) => {
  await act(async () => {
    fireEvent.press(screen.getByText(label));
  });
};

describe('<Form form={useForm()}> (native)', () => {
  beforeEach(() => {
    jest.spyOn(AccessibilityInfo, 'announceForAccessibilityWithOptions').mockImplementation(() => {});
  });
  afterEach(() => jest.restoreAllMocks());

  it('binds Form.Input to nested paths and submits the nested values', async () => {
    const state = setup();
    fireEvent.changeText(screen.getByPlaceholderText('email'), 'ada@example.com');
    fireEvent.changeText(screen.getByPlaceholderText('city'), 'London');
    fireEvent.changeText(screen.getByPlaceholderText('item'), 'two');

    expect(screen.getByPlaceholderText('city').props.value).toBe('London');
    expect(state.form.getValues().user.address.city).toBe('London');

    await press('Save');
    expect(state.onSubmit).toHaveBeenCalledTimes(1);
    expect(state.onSubmit).toHaveBeenCalledWith({
      email: 'ada@example.com',
      user: { name: '', address: { city: 'London' } },
      items: [{ name: 'two' }],
    });
  });

  it('passes the transformed values to onSubmit', async () => {
    let form!: UseFormReturn<{ email: string }, { address: string }>;
    const onSubmit = jest.fn<void, [{ address: string }]>();
    function Host() {
      form = useForm({ initialValues: { email: ' A@B.CO ' }, transformValues: (values) => ({ address: values.email.trim().toLowerCase() }) });
      return (
        <Form form={form} onSubmit={onSubmit}>
          <Form.Submit>Save</Form.Submit>
        </Form>
      );
    }
    render(<Host />);
    await press('Save');
    expect(onSubmit).toHaveBeenCalledWith({ address: 'a@b.co' });
  });

  it('validates on submit, shows the errors, and does not submit', async () => {
    const state = setup({ validate: { email: isEmail('Invalid email'), user: { address: { city: isNotEmpty('City required') } } } });
    await press('Save');
    expect(state.onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText('Invalid email')).toBeTruthy();
    expect(screen.getByText('City required')).toBeTruthy();
    expect(state.form.errors).toEqual({ email: 'Invalid email', 'user.address.city': 'City required' });

    // Typing clears that field's error (the hook's `clearInputErrorOnChange`).
    fireEvent.changeText(screen.getByPlaceholderText('email'), 'ada@example.com');
    expect(screen.queryByText('Invalid email')).toBeNull();
    fireEvent.changeText(screen.getByPlaceholderText('city'), 'Paris');
    await press('Save');
    expect(state.onSubmit).toHaveBeenCalledTimes(1);
  });

  it('follows the hook validation timing: on blur and on change', () => {
    const state = setup({
      validate: { email: isEmail('Invalid email'), user: { address: { city: isNotEmpty('City required') } } },
      validateInputOnBlur: ['email'],
      validateInputOnChange: ['user.address.city'],
    });
    fireEvent.changeText(screen.getByPlaceholderText('email'), 'nope');
    expect(screen.queryByText('Invalid email')).toBeNull();
    fireEvent(screen.getByPlaceholderText('email'), 'blur');
    expect(screen.getByText('Invalid email')).toBeTruthy();
    expect(state.form.isTouched('email')).toBe(true);
    expect(state.context.touched.email).toBe(true);

    fireEvent.changeText(screen.getByPlaceholderText('city'), 'x');
    fireEvent.changeText(screen.getByPlaceholderText('city'), '');
    expect(screen.getByText('City required')).toBeTruthy();
    // Blurring a field that is not validated on blur only touches it.
    fireEvent(screen.getByPlaceholderText('item'), 'blur');
    expect(state.form.isTouched('items.0.name')).toBe(true);
  });

  it('awaits async validation, reports submitting on Form.Submit, and ignores a second submit', async () => {
    let finish!: (error: string | null) => void;
    const state = setup({
      validate: { email: () => new Promise<string | null>((resolve) => (finish = resolve)) },
    });
    const button = () => screen.getByRole('button');

    fireEvent.changeText(screen.getByPlaceholderText('email'), 'taken@example.com');
    await press('Save');
    expect(state.form.submitting).toBe(true);
    expect(state.context.isSubmitting).toBe(true);
    expect(button().props.accessibilityState?.disabled ?? button().props['aria-disabled']).toBe(true);
    await act(async () => {
      void state.context.submitForm();
    });

    await act(async () => finish('Already taken'));
    expect(state.onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText('Already taken')).toBeTruthy();
    expect(state.form.submitting).toBe(false);

    fireEvent.changeText(screen.getByPlaceholderText('email'), 'free@example.com');
    await press('Save');
    await act(async () => finish(null));
    expect(state.onSubmit).toHaveBeenCalledTimes(1);
    expect(state.onSubmit.mock.calls[0][0].email).toBe('free@example.com');
  });

  it('keeps submitting while an async onSubmit is pending and resolves submitForm when it settles', async () => {
    const state = setup();
    let done!: () => void;
    state.onSubmit.mockImplementation(() => new Promise<void>((resolve) => (done = resolve)));
    let settled = false;
    await act(async () => {
      void state.context.submitForm().then(() => (settled = true));
    });
    expect(state.form.submitting).toBe(true);
    expect(settled).toBe(false);
    await act(async () => done());
    expect(state.form.submitting).toBe(false);
    expect(settled).toBe(true);
  });

  it('resets values, errors and touched through the context and the hook', async () => {
    const state = setup({ validate: { email: isEmail('Invalid email') } });
    fireEvent.changeText(screen.getByPlaceholderText('city'), 'London');
    await press('Save');
    expect(screen.getByText('Invalid email')).toBeTruthy();

    act(() => state.context.resetForm());
    expect(screen.queryByText('Invalid email')).toBeNull();
    expect(screen.getByPlaceholderText('city').props.value).toBe('');
    expect(state.form.getValues()).toEqual(initialValues);
    expect(state.form.isTouched()).toBe(false);

    fireEvent.changeText(screen.getByPlaceholderText('city'), 'Rome');
    act(() => state.form.reset());
    expect(screen.getByPlaceholderText('city').props.value).toBe('');
  });

  it('adds and removes list items inside the Form', async () => {
    function Items() {
      const { form } = useFormContext<Values>();
      const items = useWatchValue(form!, 'items');
      return (
        <>
          {items.map((_, index) => (
            <Form.Field key={index} name={`items.${index}.name`}>
              <Form.Input placeholder={`item ${index}`} />
            </Form.Field>
          ))}
        </>
      );
    }
    const state = setup({ validate: { items: { name: isNotEmpty('Name the item') } } }, <Items />);

    act(() => state.form.insertListItem('items', { name: '' }));
    expect(screen.getByPlaceholderText('item 1').props.value).toBe('');
    await press('Save');
    expect(state.form.errors).toEqual({ 'items.1.name': 'Name the item' });
    expect(screen.getByText('Name the item')).toBeTruthy();

    // Removing the first item moves the error with its item.
    act(() => state.form.removeListItem('items', 0));
    expect(screen.queryByPlaceholderText('item 1')).toBeNull();
    expect(state.form.errors).toEqual({ 'items.0.name': 'Name the item' });

    fireEvent.changeText(screen.getByPlaceholderText('item 0'), 'kept');
    await press('Save');
    expect(state.onSubmit.mock.calls[0][0].items).toEqual([{ name: 'kept' }]);
  });

  it('focuses the first invalid field when submit fails', async () => {
    const state = setup({
      initialValues: { ...initialValues, email: 'ada@example.com' },
      validate: {
        email: isEmail('Invalid email'),
        user: { address: { city: isNotEmpty('City required') } },
        items: { name: (value) => (value === 'one' ? 'Rename it' : null) },
      },
    });
    // Each input gets its own spy (the mocked TextInput shares one `focus` between instances).
    const spyOn = (path: 'email' | 'user.address.city' | 'items.0.name') => {
      const focus = jest.fn();
      (state.form.getInputNode(path) as { focus: () => void }).focus = focus;
      return focus;
    };
    const email = spyOn('email');
    const city = spyOn('user.address.city');
    const item = spyOn('items.0.name');

    await press('Save');
    expect(city).toHaveBeenCalledTimes(1);
    expect(email).not.toHaveBeenCalled();
    expect(item).not.toHaveBeenCalled();
  });

  it('re-renders only the field whose slice changed', async () => {
    const commits = { host: 0, email: 0, city: 0, item: 0, submit: 0, reader: 0 };
    const count = (id: keyof typeof commits) => () => {
      commits[id]++;
    };
    let form!: UseFormReturn<Values>;
    function Reader() {
      // Reads only actions: never re-rendered by a value change.
      const context = useFormContext<Values>();
      commits.reader++;
      return <Text onPress={() => context.setFieldValue('email', 'set@example.com')}>set</Text>;
    }
    function Host() {
      form = useForm<Values>({ initialValues, validate: { email: isEmail('Invalid email') } });
      commits.host++;
      return (
        <Form form={form}>
          <Profiler id="email" onRender={count('email')}>
            <Form.Field name="email" label="Email">
              <Form.Input placeholder="email" />
            </Form.Field>
          </Profiler>
          <Profiler id="city" onRender={count('city')}>
            <Form.Field name="user.address.city">
              <Form.Input placeholder="city" />
            </Form.Field>
          </Profiler>
          <Profiler id="item" onRender={count('item')}>
            <Form.Input name="items.0.name" placeholder="item" />
          </Profiler>
          <Profiler id="submit" onRender={count('submit')}>
            <Form.Submit>Save</Form.Submit>
          </Profiler>
          <Reader />
        </Form>
      );
    }
    render(<Host />);
    const baseline = { ...commits };

    // Only the typed field commits (an Input may commit more than once per change for its own state).
    const others = (skip: keyof typeof commits, from: typeof commits) => ({ ...commits, [skip]: from[skip] });
    fireEvent.changeText(screen.getByPlaceholderText('city'), 'L');
    fireEvent.changeText(screen.getByPlaceholderText('city'), 'Lo');
    expect(commits.city).toBeGreaterThan(baseline.city);
    expect(others('city', baseline)).toEqual(baseline);

    const afterCity = { ...commits };
    fireEvent.changeText(screen.getByPlaceholderText('item'), 'two');
    expect(commits.item).toBeGreaterThan(afterCity.item);
    expect(others('item', afterCity)).toEqual(afterCity);

    // A write through the context reaches the bound input, and only it.
    const afterItem = { ...commits };
    fireEvent.press(screen.getByText('set'));
    expect(screen.getByPlaceholderText('email').props.value).toBe('set@example.com');
    expect(commits.email).toBeGreaterThan(afterItem.email);
    expect(others('email', afterItem)).toEqual(afterItem);
    expect(commits.host).toBe(1);
    expect(commits.reader).toBe(1);
  });

  it('useFormContext stays compatible and follows the state it reads', async () => {
    const renders = { values: 0, errors: 0 };
    function ValuesReader() {
      const context = useFormContext<Values>();
      renders.values++;
      return <Text testID="echo">{context.values.email}</Text>;
    }
    function ErrorsReader() {
      const context = useFormContext<Values>();
      renders.errors++;
      return <Text testID="valid">{context.isValid ? 'valid' : 'invalid'}</Text>;
    }
    const state = setup(
      { validate: { email: isEmail('Invalid email') } },
      <>
        <ValuesReader />
        <ErrorsReader />
        <Form.Input name="email" placeholder="email" />
      </>
    );
    const context = () => state.context;
    expect(context().form).toBe(state.form);
    expect(context().values).toBe(state.form.getValues());
    expect(context().errors).toEqual({});
    expect(context().isValid).toBe(true);
    expect(context().disabled).toBe(false);

    const errorRenders = renders.errors;
    fireEvent.changeText(screen.getByPlaceholderText('email'), 'nope');
    expect(screen.getByTestId('echo').props.children).toBe('nope');
    // A component that reads only error state is not re-rendered by a value change.
    expect(renders.errors).toBe(errorRenders);

    act(() => context().setFieldError('email', 'Taken'));
    expect(screen.getByTestId('valid').props.children).toBe('invalid');
    expect(context().errors).toEqual({ email: 'Taken' });
    expect(context().getFieldProps('email')).toMatchObject({ name: 'email', value: 'nope', error: 'Taken' });

    act(() => context().setFieldValue('email', 'ada@example.com'));
    expect(state.form.getValues().email).toBe('ada@example.com');
    expect(screen.getByTestId('valid').props.children).toBe('valid');

    act(() => context().setFieldTouched('email', true));
    expect(state.form.isTouched('email')).toBe(true);
    act(() => context().getFieldProps('email').onChangeText(''));
    await expect(context().validateField('email', '')).resolves.toBe('Invalid email');
    // `validateField` does not store the error.
    expect(context().errors).toEqual({});
  });

  it('lets a custom field bind through the exposed form', () => {
    function CityField() {
      const { form } = useFormContext<Values>();
      const field = useFormField(form!, 'user.address.city');
      return <Input placeholder="custom city" {...field.inputProps} />;
    }
    function NameField() {
      const { form } = useFormContext<Values>();
      return <Input placeholder="custom name" {...form!.getInputProps('user.name')} />;
    }
    const state = setup({}, <><CityField /><NameField /></>);
    fireEvent.changeText(screen.getByPlaceholderText('custom city'), 'Oslo');
    fireEvent.changeText(screen.getByPlaceholderText('custom name'), 'Ada');
    expect(screen.getByPlaceholderText('custom city').props.value).toBe('Oslo');
    expect(state.form.getValues().user).toEqual({ name: 'Ada', address: { city: 'Oslo' } });
  });

  it('applies validationSchema, Form.Field validation and validateWhen on top of the hook rules', async () => {
    let form!: UseFormReturn<Values>;
    const onSubmit = jest.fn();
    function Host() {
      form = useForm<Values>({ initialValues, validate: { email: isNotEmpty('Email required') } });
      return (
        <Form form={form} onSubmit={onSubmit} validationSchema={{ email: [validationRules.email('Schema email')] }}>
          <Form.Field name="email">
            <Form.Input placeholder="email" />
          </Form.Field>
          <Form.Field
            name="user.address.city"
            validation={[validationRules.required('City required')]}
            validateWhen={{ field: 'user.name', condition: (name) => name === 'needs-city' }}
          >
            <Form.Input placeholder="city" />
          </Form.Field>
          <Form.Field name="items.0.name" validation={[validationRules.minLength(5, 'Too short')]}>
            <Form.Input placeholder="item" />
          </Form.Field>
          <Form.Submit>Save</Form.Submit>
        </Form>
      );
    }
    render(<Host />);

    await press('Save');
    // The hook's own rule wins for a path; the field rule of another path applies.
    expect(form.errors).toEqual({ email: 'Email required', 'items.0.name': 'Too short' });

    fireEvent.changeText(screen.getByPlaceholderText('email'), 'nope');
    fireEvent.changeText(screen.getByPlaceholderText('item'), 'long enough');
    await press('Save');
    expect(form.errors).toEqual({ email: 'Schema email' });
    expect(form.validateField('items.0.name')).toEqual({ hasError: false, error: null });

    fireEvent.changeText(screen.getByPlaceholderText('email'), 'ada@example.com');
    act(() => form.setFieldValue('user.name', 'needs-city'));
    await press('Save');
    expect(form.errors).toEqual({ 'user.address.city': 'City required' });
    expect(onSubmit).not.toHaveBeenCalled();

    fireEvent.changeText(screen.getByPlaceholderText('city'), 'Lima');
    await press('Save');
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('resolves dependsOn from nested values and re-renders the field only when the outcome changes', () => {
    let commits = 0;
    const state = setup(
      {},
      <>
        <Form.Input name="user.name" placeholder="name" />
        <Profiler id="city" onRender={() => commits++}>
          <Form.Field name="user.address.city" dependsOn={[{ field: 'user.name', condition: (name) => name === 'Ada', action: 'show' }]}>
            <Form.Input placeholder="city" />
          </Form.Field>
        </Profiler>
      </>
    );
    expect(screen.queryByPlaceholderText('city')).toBeNull();
    const before = commits;
    fireEvent.changeText(screen.getByPlaceholderText('name'), 'Ad');
    expect(commits).toBe(before);
    fireEvent.changeText(screen.getByPlaceholderText('name'), 'Ada');
    expect(screen.getByPlaceholderText('city')).toBeTruthy();
    expect(state.form.getValues().user.name).toBe('Ada');
  });

  it('disables the fields and blocks submit while the Form is disabled', async () => {
    let form!: UseFormReturn<Values>;
    let context!: FormContextValue<Values>;
    const onSubmit = jest.fn();
    function Capture() {
      context = useFormContext<Values>();
      return null;
    }
    function Host() {
      form = useForm<Values>({ initialValues });
      return (
        <Form form={form} onSubmit={onSubmit} disabled>
          <Capture />
          <Form.Field name="email">
            <Form.Input placeholder="email" />
          </Form.Field>
        </Form>
      );
    }
    render(<Host />);
    expect(screen.getByPlaceholderText('email').props.editable).toBe(false);
    await act(async () => {
      await context.submitForm();
    });
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('checks the form and onSubmit types against each other', () => {
    function Typed() {
      const form = useForm<Values>({ initialValues });
      const transformed = useForm({ initialValues: { count: '1' }, transformValues: (values) => ({ count: Number(values.count) }) });
      return (
        <>
          <Form form={form} onSubmit={(values) => void values.user.address.city.toUpperCase()}>
            {null}
          </Form>
          <Form form={transformed} onSubmit={(values) => void values.count.toFixed(0)}>
            {null}
          </Form>
          {/* @ts-expect-error -- the submitted values have no `nope` */}
          <Form form={form} onSubmit={(values) => void values.nope}>
            {null}
          </Form>
        </>
      );
    }
    expect(render(<Typed />)).toBeTruthy();
  });
});

describe('<Form> without a form prop', () => {
  it('keeps its own state and exposes no form on the context', async () => {
    let context!: FormContextValue<{ name: string }>;
    const onSubmit = jest.fn();
    function Capture() {
      context = useFormContext<{ name: string }>();
      return null;
    }
    render(
      <Form initialValues={{ name: '' }} onSubmit={onSubmit} validationSchema={{ name: [validationRules.required('Name required')] }}>
        <Capture />
        <Form.Field name="name">
          <Form.Input placeholder="name" />
        </Form.Field>
        <Form.Submit>Save</Form.Submit>
      </Form>
    );
    expect(context.form).toBeUndefined();

    await press('Save');
    expect(onSubmit).not.toHaveBeenCalled();
    // The legacy error map and touched-on-submit behaviour are unchanged.
    expect(context.errors).toEqual({ name: 'Name required' });
    expect(context.touched).toEqual({ name: true });
    expect(screen.getByText('Name required')).toBeTruthy();

    await act(async () => {
      fireEvent.changeText(screen.getByPlaceholderText('name'), 'Ada');
    });
    expect(context.values).toEqual({ name: 'Ada' });
    expect(context.errors).toEqual({ name: '' });
    await press('Save');
    expect(onSubmit).toHaveBeenCalledWith({ name: 'Ada' });

    act(() => context.resetForm());
    expect(context.values).toEqual({ name: '' });
    expect(context.touched).toEqual({});
  });
});
