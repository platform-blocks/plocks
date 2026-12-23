import type { ReactNode } from 'react';
import type { FormValues } from '../components/Form/types';
import type { ValidationRule } from '../components/Input/types';
import type { FormPath, PathValue } from './paths';
import type { StandardSchemaV1 } from './resolvers';
import type { formRootRule } from './validators';

export type { FormValues };

/** A value that may arrive asynchronously. */
export type MaybePromise<T> = T | Promise<T>;

/** Errors keyed by dotted field path. Only failing fields have a key. */
export type FormErrors = Record<string, ReactNode>;

/** Touched / dirty flags keyed by dotted field path. */
export type FormStatus = Record<string, boolean>;

/**
 * A rule function: returns the error to show, or `null` / `undefined` /
 * `false` when the value is valid. May return a Promise.
 */
export type FormRuleFunction<V = unknown, Values = FormValues> = (
  value: V,
  values: Values,
  path: string
) => ReactNode | Promise<ReactNode>;

/** A field's rule: a rule function, or the `ValidationRule[]` that `Input` and `<Form>` use. */
export type FormRule<V = unknown, Values = FormValues> = FormRuleFunction<V, Values> | ValidationRule[];

type Leaf = string | number | boolean | bigint | symbol | null | undefined | Date | RegExp | ((...args: never[]) => unknown);

type FormRuleNode<V, Values> =
  | FormRule<V, Values>
  | ([NonNullable<V>] extends [readonly (infer Item)[]]
      ? [Item] extends [Leaf]
        ? never
        : FormRulesRecord<Item, Values, V>
      : [NonNullable<V>] extends [Leaf]
        ? never
        : FormRulesRecord<NonNullable<V>, Values, V>);

/**
 * Rules mirroring the values shape. A nested object takes a nested record; a
 * list of objects takes one record applied to every item. `[formRootRule]`
 * validates the object / list itself.
 */
export type FormRulesRecord<T, Values = T, Root = T> = {
  [K in keyof T]?: FormRuleNode<T[K], Values>;
} & { [formRootRule]?: FormRule<Root, Values> };

/** The `validate` option: a rules record, a function returning all errors, or a Standard Schema. */
export type FormValidateInput<Values> =
  | FormRulesRecord<Values, Values>
  | ((values: Values) => MaybePromise<FormErrors>)
  | StandardSchemaV1;

/** Result of `form.validate()`. */
export interface FormValidationResult {
  /** True when at least one field failed. */
  hasErrors: boolean;
  /** The errors found, keyed by path. */
  errors: FormErrors;
}

/** Result of `form.validateField(path)`. */
export interface FormFieldValidationResult {
  /** True when the field failed. */
  hasError: boolean;
  /** The field's error, or `null`. */
  error: ReactNode;
}

/**
 * Which prop pair `getInputProps` produces:
 * - `'input'`: `value` / `onChangeText` + `onChange` (`Input`, `TextArea`, `PasswordInput`, ...)
 * - `'checkbox'`, `'switch'`: `checked` / `onChange`
 * - `'select'`: `value` / `onChange`, the raw value (`Select`, `SegmentedControl`, `RadioGroup`, `Slider`, date pickers, ...)
 * - `'number'`: `value` / `onChange`, coerced to a number or `undefined` (`NumberInput`)
 */
export type FormInputType = 'input' | 'checkbox' | 'switch' | 'select' | 'number';

export interface GetInputPropsOptions<T extends FormInputType = FormInputType> {
  /**
   * Which value / change props to produce.
   * @default 'input'
   */
  type?: T;
  /**
   * Include the field's `error`.
   * @default true
   */
  withError?: boolean;
  /**
   * Include `onFocus` (marks the field touched when it gains focus).
   * @default true
   */
  withFocus?: boolean;
}

/** Props every binding carries. */
export interface FormInputCommonProps {
  /** Marks the field touched and runs `validateInputOnBlur`. */
  onBlur: () => void;
  /** Marks the field touched. Absent with `withFocus: false`. */
  onFocus?: () => void;
  /** The field's error. Absent with `withError: false`. */
  error?: ReactNode;
  /** Registers the input so `form.focusInput(path)` can focus it. */
  ref: (node: unknown) => void;
}

type TextValue<V> = undefined extends V ? NonNullable<V> | '' : null extends V ? NonNullable<V> | '' : V;

/** Binding for text fields. */
export interface FormTextInputProps<V> extends FormInputCommonProps {
  /** Current value (`''` while the stored value is `null` / `undefined`). */
  value: TextValue<V>;
  /** Stores the new text. */
  onChangeText: (value: V) => void;
  /** Stores a raw value, or the text of a change event (`nativeEvent.text` / `target.value`). */
  onChange: (valueOrEvent: unknown) => void;
}

/** Binding for `Checkbox` / `Switch`. */
export interface FormCheckedInputProps extends FormInputCommonProps {
  /** Current value as a boolean. */
  checked: boolean;
  /** Stores a boolean, or the `checked` of a change event. */
  onChange: (checkedOrEvent: unknown) => void;
}

/** Binding for controls with a `value` / `onChange` pair. */
export interface FormValueInputProps<V> extends FormInputCommonProps {
  /** Current value. */
  value: V;
  /** Stores the new value. */
  onChange: (value: V | null | undefined) => void;
}

/** What `getInputProps(path, { type })` returns for a field of type `V`. */
export type GetInputPropsReturn<V, T extends FormInputType = 'input'> = T extends 'checkbox' | 'switch'
  ? FormCheckedInputProps
  : T extends 'select' | 'number'
    ? FormValueInputProps<V>
    : FormTextInputProps<V>;

export interface SetFieldValueOptions {
  /**
   * Notify the field's subscribers (re-render the bound input). Pass `false`
   * to write silently; `watch` callbacks still run.
   * @default true
   */
  forceUpdate?: boolean;
}

/** Payload of a `watch` callback. */
export interface FormWatchPayload<V = unknown> {
  /** Value before the change. */
  previousValue: V;
  /** Value after the change. */
  value: V;
  /** Whether the field is touched. */
  touched: boolean;
  /** Whether the field differs from its initial value. */
  dirty: boolean;
}

/** A handle on one field: live getters, setters and its input binding. Stable per path. */
export interface FormFieldHandle<V = unknown> {
  /** The field's dotted path. */
  readonly path: string;
  /** Current value (read at access time; not reactive on its own). */
  readonly value: V;
  /** Current error. */
  readonly error: ReactNode;
  /** Reads the current value. */
  getValue: () => V;
  /** Writes the value. */
  setValue: (value: V | ((previous: V) => V), options?: SetFieldValueOptions) => void;
  /** Sets the field's error. */
  setError: (error: ReactNode) => void;
  /** Clears the field's error. */
  clearError: () => void;
  /** Whether the field differs from its initial value. */
  isDirty: () => boolean;
  /** Whether the field has been focused or blurred. */
  isTouched: () => boolean;
  /** Validates this field and stores its error. */
  validate: () => MaybePromise<FormFieldValidationResult>;
  /** Restores the field's initial value and clears its error and touched state. */
  reset: () => void;
  /** Focuses the field's registered input. Returns whether something was focused. */
  focus: () => boolean;
  /** The field's input binding, like `form.getInputProps(path, options)`. */
  getInputProps: <T extends FormInputType = 'input'>(options?: GetInputPropsOptions<T>) => GetInputPropsReturn<V, T>;
}

/** Payload of `enhanceGetInputProps`. */
export interface EnhanceGetInputPropsPayload<Values, Transformed = Values> {
  /** The props `getInputProps` built. */
  inputProps: Record<string, unknown>;
  /** The field's dotted path. */
  field: string;
  /** The options `getInputProps` was called with. */
  options: GetInputPropsOptions;
  /** The form. */
  form: UseFormReturn<Values, Transformed>;
}

export interface UseFormOptions<Values extends FormValues = FormValues, Transformed = Values> {
  /**
   * `'uncontrolled'`: values live in a store; a change re-renders only what
   * subscribes to that field (`FormField`, `useFormField`, or the component
   * that read it through `form.getInputProps`). `'controlled'`: every change
   * re-renders the component that called `useForm`.
   * @default 'uncontrolled'
   */
  mode?: 'uncontrolled' | 'controlled';
  /** Initial values. Also what `reset()` restores and what dirty state compares against. */
  initialValues?: Values;
  /** Errors to start with. */
  initialErrors?: FormErrors;
  /** Explicit dirty flags to start with. */
  initialDirty?: FormStatus;
  /** Touched flags to start with. */
  initialTouched?: FormStatus;
  /**
   * Validation: a rules record mirroring the values shape, a function
   * returning every error, or a Standard Schema (Zod, Valibot, ArkType, ...).
   */
  validate?: FormValidateInput<Values>;
  /**
   * Validate a field when its value changes: all fields (`true`) or the listed
   * paths (`*` matches any list index: `users.*.name`).
   * @default false
   */
  validateInputOnChange?: boolean | readonly string[];
  /**
   * Validate a field when it loses focus: all fields (`true`) or the listed
   * paths (`*` matches any list index).
   * @default false
   */
  validateInputOnBlur?: boolean | readonly string[];
  /**
   * Clear a field's error when its value changes (unless it is validated on change).
   * @default true
   */
  clearInputErrorOnChange?: boolean;
  /** Maps the values before they reach the `onSubmit` handler and `getTransformedValues()`. */
  transformValues?: (values: Values) => Transformed;
  /** Called after any value change with the new and previous values. */
  onValuesChange?: (values: Values, previous: Values) => void;
  /** Adds props to every `getInputProps` result (e.g. `disabled` while submitting). */
  enhanceGetInputProps?: (payload: EnhanceGetInputPropsPayload<Values, Transformed>) => Record<string, unknown> | void;
  /** A name for the form (exposed as `form.name`). */
  name?: string;
}

/** A change published by the form store. */
export interface FormStoreChange {
  /** What changed. */
  kind: 'values' | 'errors' | 'touched' | 'dirty' | 'submitting';
  /** The paths that changed (`''` is the whole form). */
  paths: readonly string[];
  /** A silent value write (`forceUpdate: false`): `watch` hears it, render subscribers do not. */
  silent?: boolean;
}

export interface FormSubscribeOptions {
  /** Only hear changes at, under or above this path. */
  path?: string;
  /** Only hear these kinds of change. */
  kinds?: readonly FormStoreChange['kind'][];
  /**
   * Also hear silent value writes.
   * @default false
   */
  includeSilent?: boolean;
}

/** The form API returned by `useForm`. Every method is stable across renders. */
export interface UseFormReturn<Values = FormValues, Transformed = Values> {
  /** The `name` option. */
  readonly name: string | undefined;
  /** The `mode` option. */
  readonly mode: 'uncontrolled' | 'controlled';
  /**
   * Current values. Reactive in controlled mode. In uncontrolled mode this is
   * a snapshot read at access time and the component is not re-rendered when
   * it changes: do not render from it; use `useWatchValue` / `FormField`.
   */
  readonly values: Values;
  /** Current errors, keyed by path. Reactive in both modes. */
  readonly errors: FormErrors;
  /** True while an async `onSubmit` handler (or async validation on submit) is pending. Reactive in both modes. */
  readonly submitting: boolean;
  /** True once `initialize()` has run. */
  readonly initialized: boolean;

  /** Reads the current values (always up to date, in handlers and effects too). */
  getValues: () => Values;
  /** Reads the values `reset()` restores. */
  getInitialValues: () => Values;
  /** The current values passed through `transformValues`. */
  getTransformedValues: (values?: Values) => Transformed;
  /** Shallow-merges values into the form. */
  setValues: (values: Partial<Values> | ((current: Values) => Partial<Values>)) => void;
  /** Writes one field. Only the objects along the path are copied. */
  setFieldValue: <P extends FormPath<Values>>(
    path: P,
    value: PathValue<Values, P> | ((previous: PathValue<Values, P>) => PathValue<Values, P>),
    options?: SetFieldValueOptions
  ) => void;
  /** Replaces the values `reset()` restores and dirty state compares against. */
  setInitialValues: (values: Values) => void;
  /** Sets values and initial values once (later calls are ignored): for data that arrives after mount. */
  initialize: (values: Values) => void;
  /** Restores the initial values and clears errors, touched and dirty state. */
  reset: () => void;
  /** Restores one field's initial value and clears its error and touched state. */
  resetField: (path: FormPath<Values>) => void;

  /** Replaces all errors. */
  setErrors: (errors: FormErrors | ((current: FormErrors) => FormErrors)) => void;
  /** Sets one field's error (`null` clears it). */
  setFieldError: (path: FormPath<Values>, error: ReactNode) => void;
  /** Clears all errors. */
  clearErrors: () => void;
  /** Clears one field's error. */
  clearFieldError: (path: FormPath<Values>) => void;

  /**
   * Validates every field and stores the errors. Returns the result directly
   * when all rules are synchronous, and a Promise when any rule is async
   * (`await form.validate()` works for both).
   */
  validate: () => MaybePromise<FormValidationResult>;
  /** Validates one field and stores its error. */
  validateField: (path: FormPath<Values>) => MaybePromise<FormFieldValidationResult>;
  /** Runs validation without storing errors: for the whole form, or one field. */
  isValid: (path?: FormPath<Values>) => MaybePromise<boolean>;

  /** Whether the form (or the field, or anything under it) differs from the initial values. */
  isDirty: (path?: FormPath<Values>) => boolean;
  /** Whether the form (or the field, or anything under it) has been focused or blurred. */
  isTouched: (path?: FormPath<Values>) => boolean;
  /** Replaces the touched flags. */
  setTouched: (touched: FormStatus | ((current: FormStatus) => FormStatus)) => void;
  /** Replaces the explicit dirty flags, which take precedence over comparing with the initial values. */
  setDirty: (dirty: FormStatus | ((current: FormStatus) => FormStatus)) => void;
  /** Clears touched flags. */
  resetTouched: () => void;
  /** Clears explicit dirty flags and makes `values` (default: the current values) the clean state. */
  resetDirty: (values?: Values) => void;

  /** Inserts an item into the list at `path` (appends without `index`). Errors, touched and dirty flags of later items shift with them. */
  insertListItem: (path: FormPath<Values>, item: unknown, index?: number) => void;
  /** Removes the item at `index` from the list at `path`, with its errors and flags. */
  removeListItem: (path: FormPath<Values>, index: number) => void;
  /** Moves a list item. Errors, touched and dirty flags move with the items. */
  reorderListItem: (path: FormPath<Values>, payload: { from: number; to: number }) => void;
  /** Replaces the item at `index` of the list at `path` and clears that item's errors. */
  replaceListItem: (path: FormPath<Values>, index: number, item: unknown) => void;

  /**
   * Props binding an input to the field: spread them onto the input. In
   * uncontrolled mode the component that calls this during render subscribes
   * to that field (so the input stays in sync); bind through `FormField` /
   * `useFormField` to re-render only the field.
   */
  getInputProps: <P extends FormPath<Values>, T extends FormInputType = 'input'>(
    path: P,
    options?: GetInputPropsOptions<T>
  ) => GetInputPropsReturn<PathValue<Values, P>, T>;
  /** A stable handle on one field, for reusable field components. */
  getField: <P extends FormPath<Values>>(path: P) => FormFieldHandle<PathValue<Values, P>>;
  /** Focuses the input registered for `path` (through the binding's `ref`), or the first focusable element inside it on web. Returns whether something was focused. */
  focusInput: (path: FormPath<Values>) => boolean;
  /** The node registered for `path`, or `null`. */
  getInputNode: (path: FormPath<Values>) => unknown;

  /**
   * Builds a submit handler, usable as a `Button`'s `onPress` (or a web
   * form's `onSubmit`: a passed event gets `preventDefault()`). It validates,
   * then calls `handleValid` with the (transformed) values, or `handleInvalid`
   * with the errors. While `handleValid`'s Promise is pending, `submitting` is true.
   */
  onSubmit: (
    handleValid?: (values: Transformed, event?: unknown) => unknown,
    handleInvalid?: (errors: FormErrors, values: Values, event?: unknown) => void
  ) => (event?: unknown) => void;
  /** A reset handler, usable as a `Button`'s `onPress` (or a web form's `onReset`). */
  onReset: (event?: unknown) => void;
  /** Sets the `submitting` flag by hand. */
  setSubmitting: (submitting: boolean) => void;

  /**
   * Calls `callback` whenever the value at `path` changes, without re-rendering
   * anything. Returns the unsubscribe function: call it from an effect's cleanup.
   */
  watch: <P extends FormPath<Values>>(
    path: P,
    callback: (payload: FormWatchPayload<PathValue<Values, P>>) => void
  ) => () => void;
  /** Low-level subscription to store changes (what the `useFormField` family is built on). Returns the unsubscribe function. */
  subscribe: (listener: (change: FormStoreChange) => void, options?: FormSubscribeOptions) => () => void;
}
