import type React from 'react';
import type { StyleProp, TextStyle, ViewStyle } from 'react-native';
import type { StylesApiProps } from '../../core/theme/slotStyles';
import type { BaseProps } from '../../core/types/base';
import type { FieldStylesNames } from '../_internal/Field/Field';
import type { ButtonProps } from '../Button/types';
import type { UseFormReturn } from '../../form/types';
import type { InputProps, ValidationRule } from '../Input/types';

/**
 * A form's value bag, keyed by field name.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- the bag holds whatever each field produces; `unknown` would force a cast in every onSubmit/validate handler
export type FormValues = Record<string, any>;

/**
 * Named parts of a `Form.Field`, for the `styles` prop and
 * `theme.components.FormField.styles`. They apply to the frame it draws when
 * it has a `label`, `description`, `error` or `helperText`.
 *
 * - `root` — the outer wrapper
 * - `label` — the label text
 * - `description` — the description text under the label
 * - `error` — the error message text
 * - `helperText` — the helper text
 */
export type FormFieldStylesNames = FieldStylesNames;

export type ValidationSchema<T extends FormValues = FormValues> = Partial<Record<Extract<keyof T, string>, ValidationRule[]>>;

/** What `getFieldProps(name)` returns: spread onto a text field to bind it to the form. */
export interface FormFieldBinding<V = FormValues[string]> {
  value: V;
  onChangeText: (value: unknown) => void;
  onBlur: () => void;
  error?: string;
  name: string;
}

/** Rules a `Form.Field` adds for its field, optionally only while a condition holds. */
export interface FormFieldValidation {
  rules?: ValidationRule[];
  when?: FormFieldProps['validateWhen'];
}

export interface FormContextValue<T extends FormValues = FormValues> {
  /** Form values */
  values: T;

  /** Form errors */
  errors: Record<string, string>;

  /** Touched fields */
  touched: Record<string, boolean>;

  /** Whether form is disabled */
  disabled: boolean;

  /** Whether form is submitting */
  isSubmitting: boolean;

  /** Whether form is valid */
  isValid: boolean;

  /** Validate a single field */
  validateField: <K extends Extract<keyof T, string>>(name: K, value: T[K]) => Promise<string | null>;

  /** Set field value */
  setFieldValue: <K extends Extract<keyof T, string>>(name: K, value: T[K]) => void;

  /** Set field error */
  setFieldError: (name: string, error: string | null) => void;

  /** Set field as touched */
  setFieldTouched: (name: string, touched: boolean) => void;

  /** Get field props for binding */
  getFieldProps: <K extends Extract<keyof T, string>>(name: K) => FormFieldBinding<T[K]>;

  /**
   * Registers field-level validation (used by `Form.Field`'s `validation` /
   * `validateWhen`); returns the unregister function.
   */
  registerFieldValidation: (name: string, validation: () => FormFieldValidation) => () => void;

  /** Submit form */
  submitForm: () => Promise<void>;

  /** Reset form */
  resetForm: () => void;

  /**
   * The `useForm` object the `Form` was given through its `form` prop, for
   * custom fields (`form.getInputProps(path)`, `useFormField(form, path)`,
   * list helpers, ...). `undefined` in a `Form` that manages its own state.
   */
  form?: UseFormReturn<T>;
}

export interface FormProps<T extends FormValues = FormValues, Submitted = T> extends BaseProps<ViewStyle> {
  /**
   * A form from `useForm(...)`. When given, the `Form` keeps no state of its
   * own: `Form.Field` / `Form.Input` / `Form.Error` / `Form.Submit` bind to
   * that form's store (each re-renders only when its own slice changes), field
   * names may be nested paths (`user.address.city`, `items.0.name`), and
   * `onSubmit` receives the validated (and `transformValues`-mapped) values.
   * Initial values, validation and validation timing then come from the
   * `useForm` options: `initialValues`, `validate`, `validateOnChange` and
   * `validateOnBlur` on the `Form` are ignored (`validationSchema` and
   * `Form.Field`'s `validation` still apply, on top of the hook's `validate`).
   */
  form?: UseFormReturn<T, Submitted>;

  /** Initial form values. Ignored with `form` (use `useForm({ initialValues })`). */
  initialValues?: T;

  /** Form validation schema */
  validationSchema?: ValidationSchema<T>;

  /** Submit handler: called with the values once they are valid. */
  onSubmit?: (values: Submitted) => void | Promise<void>;

  /** Validation handler. Ignored with `form` (use `useForm({ validate })`). */
  validate?: (values: T) => Record<string, string> | Promise<Record<string, string>>;

  /** Whether form is disabled */
  disabled?: boolean;

  /** Whether to validate on change. Ignored with `form` (use `useForm({ validateInputOnChange })`). */
  validateOnChange?: boolean;

  /** Whether to validate on blur. Ignored with `form` (use `useForm({ validateInputOnBlur })`). */
  validateOnBlur?: boolean;

  /** Children components */
  children: React.ReactNode;
}

export interface FormFieldDependency {
  field: string;
  condition: (value: unknown, formValues: FormValues) => boolean;
  action: 'show' | 'hide' | 'enable' | 'disable' | 'require';
}

/**
 * One field of a form. Two roles, usable together:
 * - **binding** (`name` inside a `Form`): `Form.Input` / `Form.Label` /
 *   `Form.Error` inside it pick up the name, disabled and required state;
 *   `dependsOn` shows/hides/enables/requires it from other values;
 *   `validation` / `validateWhen` add field-level rules.
 * - **layout** (`label`, `description`, `error`, `helperText`): renders them
 *   around the children through the shared field frame, labelling a library
 *   input inside it that has no label of its own.
 */
export interface FormFieldProps extends BaseProps<ViewStyle>, StylesApiProps<FormFieldStylesNames, FormFieldProps> {
  /** Field name (binds the field to the enclosing `Form`). With `<Form form={...}>` it may be a nested path (`user.address.city`, `items.0.name`). */
  name?: string;

  /** Field dependencies for conditional logic */
  dependsOn?: FormFieldDependency[];

  /** Only validate this field (its `validation` rules) while the condition holds. */
  validateWhen?: {
    field: string;
    condition: (value: unknown, formValues: FormValues) => boolean;
  };

  /** Validation rules for this field, added to the form's `validationSchema`. */
  validation?: ValidationRule[];

  /** Label rendered above (or beside) the field. */
  label?: React.ReactNode;

  /** Description rendered under the label. */
  description?: React.ReactNode;

  /** Error message. Defaults to the form's error for `name` once touched (when a label is shown). */
  error?: React.ReactNode;

  /** Helper text under the field when there is no error. */
  helperText?: React.ReactNode;

  /** Marks the field required. */
  required?: boolean;

  /**
   * Where the label goes. `'start'` / `'end'` put it beside the field (logical:
   * they follow the reading direction).
   */
  labelPosition?: 'top' | 'start' | 'end';

  /** Children components */
  children: React.ReactNode;
}

/** Props of `Form.Input`: an `Input` bound to the form field `name` (or the enclosing `Form.Field`'s). */
export type FormInputProps = InputProps;

export interface FormLabelProps {
  /** Name of the field this labels (defaults to the enclosing `Form.Field`'s). */
  htmlFor?: string;

  /** Whether field is required */
  required?: boolean;

  /** Label content */
  children: React.ReactNode;

  style?: StyleProp<TextStyle>;
  testID?: string;
}

export interface FormErrorProps {
  /** Field name to show error for */
  name?: string;

  /** Custom error message */
  error?: string;

  style?: StyleProp<TextStyle>;
  testID?: string;
}

export interface FormSubmitProps extends Omit<ButtonProps, 'onPress' | 'title' | 'children'> {
  /** Submit button content */
  children: React.ReactNode;
}
