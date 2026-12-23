import type { ReactNode } from 'react';
import type { ValidationRule, PasswordStrengthRule } from '../components/Input/types';
import { validatePasswordStrength, validationRules } from '../components/Input/validation';
import { getPath } from './paths';
import type { FormRule, FormRuleFunction } from './types';

/**
 * Key of the rule for a whole object or list in a rules record:
 * `{ users: { [formRootRule]: (list) => ..., name: (name) => ... } }`.
 */
export const formRootRule: unique symbol = Symbol.for('plocks-form-root-rule');

export function isPromiseLike<T = unknown>(value: unknown): value is PromiseLike<T> {
  return (
    value !== null &&
    (typeof value === 'object' || typeof value === 'function') &&
    typeof (value as { then?: unknown }).then === 'function'
  );
}

/** True when a rule result counts as an error (`null`, `undefined`, `false` and `''` mean valid). */
export function isError(result: ReactNode): boolean {
  return result !== null && result !== undefined && result !== false && result !== '';
}

/**
 * Checks one `ValidationRule` the way `validateValue` does, but synchronously
 * unless a `custom` validator returns a Promise. (`validateValue` is always
 * async; the form needs a sync path so validating on submit does not defer.)
 */
function checkRule(rule: ValidationRule, value: unknown, values: unknown): boolean | PromiseLike<boolean> {
  switch (rule.type) {
    case 'required':
      return value !== undefined && value !== null && value !== '';
    case 'minLength':
      return typeof value === 'string' ? value.length >= (Number(rule.value) || 0) : true;
    case 'maxLength':
      return typeof value === 'string' ? value.length <= (Number(rule.value) || Infinity) : true;
    case 'pattern':
      if (typeof value === 'string' && rule.value) {
        const regex = rule.value instanceof RegExp ? rule.value : new RegExp(String(rule.value));
        return regex.test(value);
      }
      return true;
    case 'passwordStrength':
      return validatePasswordStrength(typeof value === 'string' ? value : '', rule as PasswordStrengthRule);
    case 'custom':
      if (!rule.validator) return true;
      try {
        return rule.validator(value, values as Record<string, unknown> | undefined);
      } catch {
        return false;
      }
    default:
      return true;
  }
}

/**
 * Runs `ValidationRule`s (the rule objects `Input` and `<Form>` use) against a
 * value and returns the first failing rule's message, or `null`. Synchronous
 * unless a `custom` validator is asynchronous; a validator that throws or
 * rejects fails its rule.
 */
export function runValidationRules(
  value: unknown,
  rules: readonly ValidationRule[],
  values?: unknown
): ReactNode | Promise<ReactNode> {
  const from = (start: number): ReactNode | Promise<ReactNode> => {
    for (let index = start; index < rules.length; index++) {
      const rule = rules[index];
      const valid = checkRule(rule, value, values);
      if (isPromiseLike<boolean>(valid)) {
        return Promise.resolve(valid).then(
          (ok) => (ok ? from(index + 1) : rule.message),
          () => rule.message
        );
      }
      if (!valid) return rule.message;
    }
    return null;
  };
  return from(0);
}

/** Runs a form rule: a rule function, or a list of `ValidationRule`s. */
export function runRule<V, Values>(
  rule: FormRule<V, Values>,
  value: V,
  values: Values,
  path: string
): ReactNode | Promise<ReactNode> {
  return Array.isArray(rule) ? runValidationRules(value, rule, values) : rule(value, values, path);
}

const passes = (rule: ValidationRule, value: unknown) => checkRule(rule, value, undefined) === true;

/** A built-in validator: usable for a field of any type. */
export type FormValidator = (value: unknown, values?: unknown, path?: string) => ReactNode;

/**
 * Fails for `undefined`, `null`, `''` (the shared `required` rule), and also
 * whitespace-only strings, empty arrays and `false` (an unchecked checkbox).
 * @param error Error to report. Defaults to the `required` rule's message.
 */
export function isNotEmpty(error?: ReactNode): FormValidator {
  const rule = validationRules.required();
  return (value) => {
    const filled =
      passes(rule, value) &&
      value !== false &&
      !(typeof value === 'string' && value.trim() === '') &&
      !(Array.isArray(value) && value.length === 0);
    return filled ? null : (error ?? rule.message);
  };
}

/**
 * Fails unless the value is a string matching the shared `email` rule.
 * @param error Error to report. Defaults to the `email` rule's message.
 */
export function isEmail(error?: ReactNode): FormValidator {
  const rule = validationRules.email();
  return (value) => (typeof value === 'string' && passes(rule, value) ? null : (error ?? rule.message));
}

/**
 * Fails unless the value is a string matching `pattern` (the shared `pattern` rule).
 * @param error Error to report. Defaults to `'Invalid format'`.
 */
export function matches(pattern: RegExp, error: ReactNode = 'Invalid format'): FormValidator {
  const rule: ValidationRule = { type: 'pattern', value: pattern, message: 'Invalid format' };
  return (value) => (typeof value === 'string' && passes(rule, value) ? null : error);
}

/**
 * Fails unless the value is a number within `min`..`max` (both inclusive, both optional).
 * @param error Error to report. Defaults to a message naming the bounds.
 */
export function isInRange({ min, max }: { min?: number; max?: number }, error?: ReactNode): FormValidator {
  const fallback =
    min !== undefined && max !== undefined
      ? `Must be between ${min} and ${max}`
      : min !== undefined
        ? `Must be at least ${min}`
        : `Must be at most ${max}`;
  return (value) => {
    const valid =
      typeof value === 'number' &&
      !Number.isNaN(value) &&
      (min === undefined || value >= min) &&
      (max === undefined || value <= max);
    return valid ? null : (error ?? fallback);
  };
}

/**
 * Fails unless the value's length (string, trimmed; or array) is exactly
 * `length`, or within `{ min, max }`. String bounds use the shared
 * `minLength` / `maxLength` rules.
 * @param error Error to report. Defaults to the failing rule's message.
 */
export function hasLength(length: number | { min?: number; max?: number }, error?: ReactNode): FormValidator {
  const exact = typeof length === 'number';
  const min = exact ? length : length.min;
  const max = exact ? length : length.max;
  const minRule = min === undefined ? null : validationRules.minLength(min);
  const maxRule = max === undefined ? null : validationRules.maxLength(max);
  const exactMessage = exact ? `Must be exactly ${length} characters` : undefined;
  return (value) => {
    if (typeof value === 'string') {
      const text = value.trim();
      if (minRule && !passes(minRule, text)) return error ?? exactMessage ?? minRule.message;
      if (maxRule && !passes(maxRule, text)) return error ?? exactMessage ?? maxRule.message;
      return null;
    }
    if (Array.isArray(value)) {
      const valid = (min === undefined || value.length >= min) && (max === undefined || value.length <= max);
      if (valid) return null;
      return error ?? (exact ? `Must have exactly ${length} items` : min !== undefined && value.length < min ? `Must have at least ${min} items` : `Must have no more than ${max} items`);
    }
    return error ?? exactMessage ?? minRule?.message ?? maxRule?.message ?? true;
  };
}

/**
 * Fails unless the value strictly equals the value at `field` (a dotted path),
 * e.g. a password confirmation.
 * @param error Error to report. Defaults to `'Values do not match'`.
 */
export function matchesField(field: string, error: ReactNode = 'Values do not match'): FormValidator {
  return (value, values) => (value === getPath(values, field) ? null : error);
}

/**
 * Applies `rule` only while `condition` holds; otherwise the field is valid.
 *
 * ```ts
 * validate: { company: when((values) => values.isBusiness, isNotEmpty('Company is required')) }
 * ```
 */
export function when<V, Values>(
  condition: (values: Values, value: V, path: string) => boolean,
  rule: FormRule<NoInfer<V>, NoInfer<Values>>
): FormRuleFunction<V, Values> {
  return (value, values, path) => (condition(values, value, path) ? runRule(rule, value, values, path) : null);
}
