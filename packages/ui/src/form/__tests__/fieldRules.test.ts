import { validationRules } from '../../components/Input/validation';
import { createFormStore } from '../store';
import { isNotEmpty } from '../validators';

interface Values {
  email: string;
  user: { name: string };
}

const create = (validate?: Parameters<typeof createFormStore<Values>>[0]['validate']) =>
  createFormStore<Values>({ initialValues: { email: '', user: { name: '' } }, validate });

describe('form store field rules', () => {
  it('runs registered rules with validate() and validateField(), and stops after unregistering', () => {
    const store = create();
    const off = store.registerFieldRule('user.name', () => [validationRules.required('Name required')]);

    expect(store.validate()).toEqual({ hasErrors: true, errors: { 'user.name': 'Name required' } });
    expect(store.getErrors()).toEqual({ 'user.name': 'Name required' });
    expect(store.isValid()).toBe(false);
    expect(store.isValid('user.name')).toBe(false);

    store.setFieldValue('user.name', 'Ada');
    expect(store.validateField('user.name')).toEqual({ hasError: false, error: null });

    store.setFieldValue('user.name', '');
    off();
    expect(store.validate()).toEqual({ hasErrors: false, errors: {} });
    expect(store.validateField('user.name')).toEqual({ hasError: false, error: null });
  });

  it('lets the validate option win for a path and applies the field rule once it passes', () => {
    const store = create({ email: isNotEmpty('Email required') });
    store.registerFieldRule('email', () => (value) => (String(value).includes('@') ? null : 'Not an email'));

    expect(store.validate()).toEqual({ hasErrors: true, errors: { email: 'Email required' } });
    expect(store.validateField('email')).toEqual({ hasError: true, error: 'Email required' });

    store.setFieldValue('email', 'nope');
    expect(store.validate()).toEqual({ hasErrors: true, errors: { email: 'Not an email' } });
    expect(store.validateField('email')).toEqual({ hasError: true, error: 'Not an email' });

    store.setFieldValue('email', 'ada@example.com');
    expect(store.validate()).toEqual({ hasErrors: false, errors: {} });
  });

  it('adds to a validate function, skips a rule that reads as undefined, and reports the first of several rules', () => {
    const store = create(() => ({ email: 'From function' }));
    let active = false;
    store.registerFieldRule('user.name', () => (active ? () => 'First' : undefined));
    store.registerFieldRule('user.name', () => () => 'Second');

    expect(store.validate()).toEqual({ hasErrors: true, errors: { email: 'From function', 'user.name': 'Second' } });
    active = true;
    expect(store.validate()).toEqual({ hasErrors: true, errors: { email: 'From function', 'user.name': 'First' } });
  });

  it('awaits an async field rule and peeks without storing', async () => {
    const store = create();
    store.registerFieldRule('email', () => async (value) => (value === 'taken' ? 'Taken' : null));
    store.setFieldValue('email', 'taken');

    await expect(store.peekFieldError('email')).resolves.toBe('Taken');
    expect(store.getErrors()).toEqual({});

    await expect(store.validate()).resolves.toEqual({ hasErrors: true, errors: { email: 'Taken' } });
    expect(store.getErrors()).toEqual({ email: 'Taken' });
  });
});
