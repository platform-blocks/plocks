import { validateValue, validationRules } from '../../components/Input/validation';
import type { ValidationRule } from '../../components/Input/types';
import { issuePathToFormPath, isStandardSchema, schemaResolver, type StandardSchemaV1 } from '../resolvers';
import { hasLength, isEmail, isInRange, isNotEmpty, matches, matchesField, runValidationRules, when } from '../validators';

describe('runValidationRules', () => {
  const cases: [string, ValidationRule[], unknown[]][] = [
    ['required', [validationRules.required()], [undefined, null, '', 'a', 0, false]],
    ['minLength', [validationRules.minLength(3)], ['', 'ab', 'abc', 5]],
    ['maxLength', [validationRules.maxLength(3)], ['', 'abc', 'abcd', 12345]],
    ['email', [validationRules.email()], ['', 'a@b.co', 'nope', 3]],
    ['url', [validationRules.url()], ['http://x.y', 'x.y']],
    ['number', [validationRules.number()], ['12', '1a']],
    ['passwordStrength', [validationRules.passwordStrength({ minLength: 4, requireNumbers: true })], ['', 'abcd', 'abc1', undefined]],
    ['custom', [validationRules.custom((value: unknown) => value === 'ok', 'bad')], ['ok', 'no']],
    ['several', [validationRules.required('req'), validationRules.minLength(3, 'short')], ['', 'ab', 'abc']],
  ];

  it.each(cases)('agrees with validateValue for %s rules', async (_name, rules, inputs) => {
    for (const input of inputs) {
      const expected = (await validateValue(input, rules))[0] ?? null;
      expect(await runValidationRules(input, rules)).toBe(expected);
    }
  });

  it('is synchronous when no rule is async', () => {
    expect(runValidationRules('', [validationRules.required('req')])).toBe('req');
    expect(runValidationRules('x', [validationRules.custom(() => true, 'bad')])).toBeNull();
  });

  it('returns a Promise for an async custom rule, and fails a rejecting or throwing validator', async () => {
    const rejecting = runValidationRules('x', [validationRules.custom(() => Promise.reject(new Error('down')), 'failed')]);
    expect(rejecting).toBeInstanceOf(Promise);
    await expect(rejecting).resolves.toBe('failed');
    const throwing = () => {
      throw new Error('boom');
    };
    expect(runValidationRules('x', [validationRules.custom(throwing, 'threw')])).toBe('threw');
  });

  it('continues with later rules after an async rule passes, and passes form values to custom rules', async () => {
    const validator = jest.fn(async (_value: unknown, values?: Record<string, unknown>) => values?.other === 1);
    const rules = [validationRules.custom(validator, 'async'), validationRules.minLength(5, 'short')];
    await expect(runValidationRules('abc', rules, { other: 1 })).resolves.toBe('short');
    await expect(runValidationRules('abc', rules, { other: 2 })).resolves.toBe('async');
  });
});

describe('built-in validators', () => {
  it('isNotEmpty', () => {
    const rule = isNotEmpty('Required');
    for (const empty of [undefined, null, '', '   ', [], false]) expect(rule(empty)).toBe('Required');
    for (const filled of ['a', 0, [1], true, {}]) expect(rule(filled)).toBeNull();
    expect(isNotEmpty()('')).toBe(validationRules.required().message);
  });

  it('isEmail', () => {
    expect(isEmail('Bad')('a@b.co')).toBeNull();
    expect(isEmail('Bad')('a@b')).toBe('Bad');
    expect(isEmail('Bad')(42)).toBe('Bad');
    expect(isEmail()('x')).toBe(validationRules.email().message);
  });

  it('matches', () => {
    expect(matches(/^\d+$/, 'Digits')('123')).toBeNull();
    expect(matches(/^\d+$/, 'Digits')('12a')).toBe('Digits');
    expect(matches(/^\d+$/, 'Digits')(123)).toBe('Digits');
  });

  it('isInRange', () => {
    const rule = isInRange({ min: 1, max: 3 }, 'Range');
    expect(rule(1)).toBeNull();
    expect(rule(3)).toBeNull();
    expect(rule(0)).toBe('Range');
    expect(rule('2')).toBe('Range');
    expect(isInRange({ min: 5 })(1)).toBe('Must be at least 5');
  });

  it('hasLength', () => {
    expect(hasLength({ min: 2, max: 4 }, 'Len')('abc')).toBeNull();
    expect(hasLength({ min: 2, max: 4 }, 'Len')('a')).toBe('Len');
    expect(hasLength({ min: 2, max: 4 }, 'Len')('abcde')).toBe('Len');
    expect(hasLength(3, 'Len')('abc')).toBeNull();
    expect(hasLength(3, 'Len')('ab')).toBe('Len');
    expect(hasLength({ min: 1 }, 'Len')([])).toBe('Len');
    expect(hasLength({ min: 1 }, 'Len')([1])).toBeNull();
    expect(hasLength({ min: 2 })('a')).toBe(validationRules.minLength(2).message);
  });

  it('matchesField reads the other field by path', () => {
    const rule = matchesField('user.password', 'Mismatch');
    expect(rule('a', { user: { password: 'a' } })).toBeNull();
    expect(rule('a', { user: { password: 'b' } })).toBe('Mismatch');
  });

  it('when applies its rule only while the condition holds', () => {
    const rule = when<string, { business: boolean }>((values) => values.business, isNotEmpty('Company required'));
    expect(rule('', { business: true }, 'company')).toBe('Company required');
    expect(rule('', { business: false }, 'company')).toBeNull();
    const withRules = when<string, { business: boolean }>((values) => values.business, [validationRules.minLength(3, 'short')]);
    expect(withRules('ab', { business: true }, 'company')).toBe('short');
    expect(withRules('ab', { business: false }, 'company')).toBeNull();
  });
});

describe('schemaResolver', () => {
  const schema = (issues?: { message: string; path?: (PropertyKey | { key: PropertyKey })[] }[], async = false): StandardSchemaV1 => ({
    '~standard': {
      version: 1,
      vendor: 'test',
      validate: (value) => {
        const result = issues ? { issues } : { value };
        return async ? Promise.resolve(result) : result;
      },
    },
  });

  it('detects Standard Schema objects and functions', () => {
    expect(isStandardSchema(schema())).toBe(true);
    expect(isStandardSchema(Object.assign(() => undefined, schema()))).toBe(true);
    expect(isStandardSchema({})).toBe(false);
    expect(isStandardSchema(() => ({}))).toBe(false);
    expect(isStandardSchema(null)).toBe(false);
  });

  it('maps issue paths (keys, indices, { key } segments) to dotted paths', () => {
    expect(issuePathToFormPath(['users', 1, { key: 'name' }])).toBe('users.1.name');
    expect(issuePathToFormPath(undefined)).toBe('');
  });

  it('returns no errors for a passing schema, synchronously', () => {
    expect(schemaResolver(schema())({})).toEqual({});
  });

  it('keeps the first issue per path and stores pathless issues under the empty path', () => {
    const errors = schemaResolver(
      schema([
        { message: 'Required', path: ['email'] },
        { message: 'Second', path: ['email'] },
        { message: 'Name', path: ['users', 0, { key: 'name' }] },
        { message: 'Form' },
      ])
    )({});
    expect(errors).toEqual({ email: 'Required', 'users.0.name': 'Name', '': 'Form' });
  });

  it('resolves asynchronously for an async schema', async () => {
    const result = schemaResolver(schema([{ message: 'Bad', path: ['a'] }], true))({});
    expect(result).toBeInstanceOf(Promise);
    await expect(result).resolves.toEqual({ a: 'Bad' });
  });
});
