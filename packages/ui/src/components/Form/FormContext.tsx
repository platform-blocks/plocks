import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { isWeb } from '../../core/platform';
import { getPath } from '../../form/paths';
import type { FormStore } from '../../form/store';
import type { FormErrors, FormStoreChange, UseFormReturn } from '../../form/types';
import { getFormStore } from '../../form/useForm';
import { isError, isPromiseLike } from '../../form/validators';
import { validateValue } from '../Input/validation';
import type { ValidationRule } from '../Input/types';
import type {
  FormContextValue,
  FormFieldBinding,
  FormFieldValidation,
  FormValues,
  ValidationSchema,
} from './types';

type FieldHandlers = Pick<FormFieldBinding, 'onChangeText' | 'onBlur'>;
interface InternalFormContext extends FormContextValue {
  getFieldHandlers: (name: string) => FieldHandlers;
  /** The `useForm` store behind a `<Form form={...}>`; absent when the Form keeps its own state. */
  store?: FormStore;
}

type ChangeKind = FormStoreChange['kind'];
const VALUES: readonly ChangeKind[] = ['values'];
const ERRORS: readonly ChangeKind[] = ['errors'];
const SUBMITTING: readonly ChangeKind[] = ['submitting'];
const unsubscribed = () => () => undefined;

/**
 * Reads one slice of a `useForm` store and re-renders the caller only when
 * that slice changes. Without a store (a Form that keeps its own state) it
 * subscribes to nothing and returns `undefined`. `read` must return a
 * primitive or a reference that is stable until the slice changes.
 */
export function useStoreSlice<T>(
  store: FormStore | undefined,
  kinds: readonly ChangeKind[],
  path: string | undefined,
  read: (store: FormStore) => T
): T | undefined {
  const subscribe = useCallback(
    (notify: () => void) => (store ? store.subscribe(notify, { path, kinds }) : unsubscribed()),
    [store, path, kinds]
  );
  const snapshot = () => (store ? read(store) : undefined);
  return useSyncExternalStore(subscribe, snapshot, snapshot);
}

/** A field's error from the store (nothing without a store or a name). */
export const useStoreFieldError = (store: FormStore | undefined, name: string | undefined) =>
  useStoreSlice(name ? store : undefined, ERRORS, name, (current) => current.getError(name as string));

/** The store's submitting flag and whether it holds no errors. */
export function useStoreSubmitState(store: FormStore | undefined) {
  const isSubmitting = useStoreSlice(store, SUBMITTING, undefined, (current) => current.getSubmitting());
  const isValid = useStoreSlice(store, ERRORS, undefined, (current) => Object.keys(current.getErrors()).length === 0);
  return { isSubmitting, isValid };
}

/** A value derived from the store's values (e.g. a `dependsOn` outcome); re-renders when the derived value changes. */
export const useStoreDerived = <T extends string | number | boolean>(
  store: FormStore | undefined,
  derive: (store: FormStore) => T
) => useStoreSlice(store, VALUES, undefined, derive);

/**
 * What `useFormContext()` hands out inside a store-backed Form: the same
 * shape, re-rendering the caller when a state it actually read (`values`,
 * `errors`, `touched`, `isSubmitting`, `isValid`) changes, like the context of
 * a Form that keeps its own state does.
 */
function useReactiveContext(context: InternalFormContext | null): InternalFormContext | null {
  const store = context?.store;
  const tracking = useRef<{ used: Set<ChangeKind>; version: number } | null>(null);
  if (!tracking.current) tracking.current = { used: new Set(), version: 0 };
  const state = tracking.current;
  const subscribe = useCallback(
    (notify: () => void) =>
      store
        ? store.subscribe((change) => {
            if (!state.used.has(change.kind)) return;
            state.version++;
            notify();
          })
        : unsubscribed(),
    [store, state]
  );
  const getVersion = useCallback(() => state.version, [state]);
  const version = useSyncExternalStore(subscribe, getVersion, getVersion);
  return useMemo(() => {
    if (!context || !store) return context;
    const read = <T,>(kind: ChangeKind, value: () => T) => {
      state.used.add(kind);
      return value();
    };
    return {
      ...context,
      get values() {
        return read('values', () => context.values);
      },
      get errors() {
        return read('errors', () => context.errors);
      },
      get touched() {
        return read('touched', () => context.touched);
      },
      get isSubmitting() {
        return read('submitting', () => context.isSubmitting);
      },
      get isValid() {
        return read('errors', () => context.isValid);
      },
      get form() {
        return context.form;
      },
      getFieldProps: (name: string) => {
        state.used.add('values');
        state.used.add('errors');
        return context.getFieldProps(name);
      },
    };
    // `version` is an input: a new object per change the caller follows.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [context, store, state, version]);
}

/** The raw context for the Form's own parts, which subscribe to their slice themselves. */
export const useInternalFormContext = (): InternalFormContext | null => useContext(FormContext);

const FormContext = createContext<InternalFormContext | null>(null);
FormContext.displayName = 'FormContext';

/**
 * Returns the enclosing `Form`'s state and actions (`values`, `errors`,
 * `touched`, `isSubmitting`, `isValid`, `setFieldValue`, `getFieldProps`,
 * `submitForm`, `resetForm`, …) for custom fields and buttons, and throws
 * outside a `Form` — use `useOptionalFormContext()` for a non-throwing read.
 */
export const useFormContext = <T extends FormValues = FormValues,>(): FormContextValue<T> => {
  const context = useReactiveContext(useContext(FormContext));
  if (!context) {
    throw new Error('useFormContext must be used within a Form component');
  }
  return context as unknown as FormContextValue<T>;
};

/**
 * Returns the enclosing `Form`'s state and actions, or `null` outside one —
 * the non-throwing variant of `useFormContext()`, for inputs that bind to a
 * `Form` when there is one and work standalone otherwise.
 */
export const useOptionalFormContext = <T extends FormValues = FormValues,>(): FormContextValue<T> | null => {
  return useReactiveContext(useContext(FormContext)) as unknown as FormContextValue<T> | null;
};

/** Keep the callbacks passed to an Input stable when a sibling field changes. */
export function useInputBinding(name: string | undefined) {
  const form = useContext(FormContext);
  const getHandlers = form?.getFieldHandlers;
  const handlers = useMemo(() => name && getHandlers ? getHandlers(name) : undefined, [getHandlers, name]);
  const store = name ? form?.store : undefined;
  // Store-backed: follow this field's value and error only.
  useStoreSlice(store, VALUES, name, (current) => current.getValue(name as string));
  useStoreFieldError(store, name);
  if (!form || !name || !handlers) return undefined;
  if (store) {
    // The store's own binding: value, onChangeText / onChange, onBlur, onFocus, error, ref.
    return { ...(store.inputProps(name, undefined, false) as unknown as StoreInputBinding), name };
  }
  return {
    ...handlers,
    name,
    value: form.values[name] ?? '',
    error: form.touched[name] ? form.errors[name] || undefined : undefined,
  };
}

/** The binding a store-backed `Form.Input` receives. */
interface StoreInputBinding extends FieldHandlers {
  value: FormValues[string];
  error?: React.ReactNode;
  onChange?: (valueOrEvent: unknown) => void;
  onFocus?: () => void;
  ref?: (node: unknown) => void;
}

/** What a `Form.Field` tells the `Form.Input` / `Form.Label` / `Form.Error` inside it. */
export interface FormFieldContextValue {
  name?: string;
  disabled: boolean;
  required: boolean;
  /** Id of the field's `Form.Label`, once one has mounted. */
  labelId?: string;
  /** Called by a `Form.Label` inside the field; returns the unregister function. */
  registerLabel: (id: string) => () => void;
}

const FormFieldContext = createContext<FormFieldContextValue | null>(null);
FormFieldContext.displayName = 'FormFieldContext';

export const FormFieldContextProvider = FormFieldContext.Provider;

/** The enclosing `Form.Field`'s binding, or null. */
export const useFormFieldContext = (): FormFieldContextValue | null => useContext(FormFieldContext);

/** Id given to a field's `Form.Label` (web DOM id / native nativeID). */
export const formLabelId = (name: string) => `plocks-form-${name.replace(/[^A-Za-z0-9_-]/g, '_')}-label`;

interface FormProviderProps {
  initialValues?: FormValues;
  validationSchema?: ValidationSchema;
  onSubmit?: (values: FormValues) => void | Promise<void>;
  validate?: (values: FormValues) => Record<string, string> | Promise<Record<string, string>>;
  disabled?: boolean;
  validateOnChange?: boolean;
  validateOnBlur?: boolean;
  children: React.ReactNode;
}

const EMPTY_VALUES: FormValues = {};
const EMPTY_SCHEMA: ValidationSchema = {};

export const FormProvider: React.FC<FormProviderProps> = ({
  initialValues = EMPTY_VALUES,
  validationSchema = EMPTY_SCHEMA,
  onSubmit,
  validate,
  disabled = false,
  validateOnChange = true,
  validateOnBlur = true,
  children,
}) => {
  const [values, setValues] = useState<FormValues>(initialValues);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Refs are updated synchronously: two changes/submits in one event still see
  // the latest values, and async results never overwrite a newer edit or reset.
  const valuesRef = useRef(values);
  const revision = useRef(0);
  const editRevision = useRef(0);
  const submitRequest = useRef(0);
  const fieldRequests = useRef(new Map<string, number>());
  const submitting = useRef(false);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    const requests = fieldRequests.current;
    const invalidate = () => { revision.current++; };
    return () => { mounted.current = false; invalidate(); requests.clear(); };
  }, []);

  // Field-level rules registered by Form.Field (read lazily, so they are always current).
  const fieldValidationRef = useRef(new Map<string, () => FormFieldValidation>());

  const registerFieldValidation = useCallback((name: string, validation: () => FormFieldValidation) => {
    fieldValidationRef.current.set(name, validation);
    return () => {
      if (fieldValidationRef.current.get(name) === validation) {
        fieldValidationRef.current.delete(name);
      }
    };
  }, []);

  const rulesFor = useCallback(
    (name: string, formValues: FormValues): ValidationRule[] => {
      const rules = [...(validationSchema[name] ?? [])];
      const field = fieldValidationRef.current.get(name)?.();
      if (field?.rules?.length) {
        const applies = !field.when || field.when.condition(formValues[field.when.field], formValues);
        if (applies) rules.push(...field.rules);
      }
      return rules;
    },
    [validationSchema]
  );

  const validateField = useCallback(
    async (name: string, value: unknown): Promise<string | null> => {
      const snapshot = { ...valuesRef.current, [name]: value };
      const rules = rulesFor(name, snapshot);
      if (rules.length === 0) return null;
      const fieldErrors = await validateValue(value, rules, snapshot);
      return fieldErrors.length > 0 ? fieldErrors[0] : null;
    },
    [rulesFor]
  );

  const validateAndStore = useCallback(async (name: string, value: unknown) => {
    const request = (fieldRequests.current.get(name) ?? 0) + 1;
    fieldRequests.current.set(name, request);
    const epoch = revision.current;
    const error = await validateField(name, value);
    if (mounted.current && revision.current === epoch && fieldRequests.current.get(name) === request) {
      setErrors((prev) => prev[name] === (error || '') ? prev : { ...prev, [name]: error || '' });
    }
  }, [validateField]);

  const setFieldValue = useCallback(
    (name: string, value: unknown) => {
      valuesRef.current = { ...valuesRef.current, [name]: value };
      editRevision.current++;
      fieldRequests.current.set(name, (fieldRequests.current.get(name) ?? 0) + 1);
      setValues(valuesRef.current);
      if (validateOnChange) void validateAndStore(name, value);
    },
    [validateOnChange, validateAndStore]
  );

  const setFieldError = useCallback((name: string, error: string | null) => {
    fieldRequests.current.set(name, (fieldRequests.current.get(name) ?? 0) + 1);
    setErrors((prev) => ({ ...prev, [name]: error || '' }));
  }, []);

  const setFieldTouched = useCallback((name: string, isTouched: boolean) => {
    setTouched((prev) => ({ ...prev, [name]: isTouched }));
  }, []);

  const getFieldHandlers = useCallback(
    (name: string): FieldHandlers => ({
      onChangeText: (value: unknown) => setFieldValue(name, value),
      onBlur: () => {
        setFieldTouched(name, true);
        if (validateOnBlur) {
          void validateAndStore(name, valuesRef.current[name]);
        }
      },
    }),
    [setFieldValue, setFieldTouched, validateOnBlur, validateAndStore]
  );

  const getFieldProps = useCallback(
    (name: string): FormFieldBinding => ({
      ...getFieldHandlers(name),
      value: values[name] ?? '',
      error: touched[name] ? errors[name] || undefined : undefined,
      name,
    }),
    [values, errors, touched, getFieldHandlers]
  );

  const fieldNames = useCallback(
    () => Array.from(new Set([...Object.keys(validationSchema), ...fieldValidationRef.current.keys()])),
    [validationSchema]
  );

  const validateForm = useCallback(async (): Promise<Record<string, string>> => {
    const snapshot = valuesRef.current;
    const allErrors: Record<string, string> = {};

    if (validate) {
      Object.assign(allErrors, await validate(snapshot));
    }

    for (const fieldName of fieldNames()) {
      const rules = rulesFor(fieldName, snapshot);
      if (rules.length === 0) continue;
      const fieldErrors = await validateValue(snapshot[fieldName], rules, snapshot);
      if (fieldErrors.length > 0) {
        allErrors[fieldName] = fieldErrors[0];
      }
    }

    return allErrors;
  }, [validate, fieldNames, rulesFor]);

  const submitForm = useCallback(async () => {
    if (submitting.current || disabled) return;
    submitting.current = true;
    const ticket = ++submitRequest.current;
    const epoch = ++revision.current;
    const edits = editRevision.current;
    const snapshot = valuesRef.current;

    setIsSubmitting(true);

    try {
      // Mark every validated field as touched so its error shows.
      const touchedFields: Record<string, boolean> = {};
      for (const name of fieldNames()) touchedFields[name] = true;
      setTouched(touchedFields);

      const formErrors = await validateForm();
      if (!mounted.current || revision.current !== epoch || editRevision.current !== edits) return;
      setErrors(formErrors);

      if (Object.keys(formErrors).length === 0) {
        await onSubmit?.(snapshot);
      }
    } finally {
      if (mounted.current && submitRequest.current === ticket) {
        submitting.current = false;
        setIsSubmitting(false);
      }
    }
  }, [disabled, fieldNames, validateForm, onSubmit]);

  const resetForm = useCallback(() => {
    revision.current++;
    submitRequest.current++;
    fieldRequests.current.clear();
    valuesRef.current = initialValues;
    submitting.current = false;
    setValues(initialValues);
    setErrors({});
    setTouched({});
    setIsSubmitting(false);
  }, [initialValues]);

  const isValid = useMemo(() => Object.values(errors).every((error) => !error), [errors]);

  const contextValue = useMemo<InternalFormContext>(
    () => ({
      values,
      errors,
      touched,
      disabled,
      isSubmitting,
      isValid,
      validateField,
      setFieldValue,
      setFieldError,
      setFieldTouched,
      getFieldProps,
      getFieldHandlers,
      registerFieldValidation,
      submitForm,
      resetForm,
    }),
    [
      values,
      errors,
      touched,
      disabled,
      isSubmitting,
      isValid,
      validateField,
      setFieldValue,
      setFieldError,
      setFieldTouched,
      getFieldProps,
      getFieldHandlers,
      registerFieldValidation,
      submitForm,
      resetForm,
    ]
  );

  return <FormContext.Provider value={contextValue}>{children}</FormContext.Provider>;
};

interface StoreFormProviderProps {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- any values shape: the Form's generics are checked at the `Form` call site
  form: UseFormReturn<any, any>;
  validationSchema?: ValidationSchema;
  onSubmit?: (values: FormValues) => void | Promise<void>;
  disabled?: boolean;
  children: React.ReactNode;
}

interface PositionedNode {
  compareDocumentPosition?: (other: unknown) => number;
}

/** Focuses the first field with an error that has a registered input: in document order on web, in error order elsewhere. */
function focusFirstInvalid(store: FormStore, errors: FormErrors) {
  const candidates = Object.keys(errors)
    .map((path) => ({ path, node: store.getInputNode(path) as PositionedNode | null }))
    .filter((entry) => entry.node !== null);
  if (isWeb) {
    candidates.sort((a, b) => {
      const position = typeof a.node?.compareDocumentPosition === 'function' ? a.node.compareDocumentPosition(b.node) : 0;
      // DOCUMENT_POSITION_FOLLOWING (4): b comes after a. DOCUMENT_POSITION_PRECEDING (2): b comes before a.
      return position & 4 ? -1 : position & 2 ? 1 : 0;
    });
  }
  for (const { path } of candidates) {
    if (store.focusInput(path)) return;
  }
}

/**
 * The provider behind `<Form form={...}>`: the same context as `FormProvider`,
 * read from and written to a `useForm` store. The context object is stable
 * (its state members are live getters), so a value change re-renders only the
 * parts subscribed to that slice.
 */
export const StoreFormProvider: React.FC<StoreFormProviderProps> = ({
  form,
  validationSchema,
  onSubmit,
  disabled = false,
  children,
}) => {
  const store = getFormStore(form) as unknown as FormStore;
  const latest = useRef({ onSubmit, validationSchema, disabled });
  latest.current = { onSubmit, validationSchema, disabled };

  // `validationSchema` rules run on top of the hook's `validate`.
  const schemaKeys = validationSchema ? Object.keys(validationSchema).join('\n') : '';
  useEffect(() => {
    if (!schemaKeys) return undefined;
    const unregister = schemaKeys
      .split('\n')
      .map((key) => store.registerFieldRule(key, () => latest.current.validationSchema?.[key]));
    return () => unregister.forEach((off) => off());
  }, [store, schemaKeys]);

  const contextValue = useMemo<InternalFormContext>(() => {
    const binding = (name: string) => store.inputProps(name, undefined, false) as unknown as StoreInputBinding;
    const getFieldHandlers = (name: string): FieldHandlers => {
      const { onChangeText, onBlur } = binding(name);
      return { onChangeText, onBlur };
    };
    return {
      store,
      disabled,
      get values() {
        return store.getValues();
      },
      get errors() {
        return store.getErrors() as Record<string, string>;
      },
      get touched() {
        return store.getTouched();
      },
      get isSubmitting() {
        return store.getSubmitting();
      },
      get isValid() {
        return Object.keys(store.getErrors()).length === 0;
      },
      get form() {
        return (store.form ?? undefined) as UseFormReturn<FormValues> | undefined;
      },
      // Validates the stored value (the `value` argument is not used) without storing the error.
      validateField: (name: string) =>
        Promise.resolve(store.peekFieldError(name)).then((error) => (isError(error) ? (error as string) : null)),
      setFieldValue: (name: string, value: unknown) => store.setFieldValue(name, value),
      setFieldError: (name: string, error: string | null) => store.setFieldError(name, error),
      setFieldTouched: (name: string, isTouched: boolean) =>
        store.setTouched((current) => ({ ...current, [name]: isTouched })),
      getFieldHandlers,
      getFieldProps: (name: string): FormFieldBinding => {
        const { value, onChangeText, onBlur, error } = binding(name);
        return { value: value ?? '', onChangeText, onBlur, error: (error as string | undefined) || undefined, name };
      },
      registerFieldValidation: (name: string, validation: () => FormFieldValidation) =>
        store.registerFieldRule(name, () => {
          const field = validation();
          if (!field.rules?.length) return undefined;
          const values = store.getValues();
          if (field.when && !field.when.condition(getPath(values, field.when.field), values)) return undefined;
          return field.rules;
        }),
      submitForm: () => {
        // One submit at a time, like the store's own handler.
        if (latest.current.disabled || store.getSubmitting()) return Promise.resolve();
        return new Promise<void>((resolve, reject) => {
          store.onSubmit(
            (submitted) => {
              let result: void | Promise<void>;
              try {
                result = latest.current.onSubmit?.(submitted as FormValues);
              } catch (error) {
                reject(error);
                return undefined;
              }
              if (!isPromiseLike(result)) {
                resolve();
                return undefined;
              }
              const work = Promise.resolve(result);
              work.then(() => resolve(), reject);
              // The rejection reaches the caller through `submitForm()`; the store only needs to know when it settled.
              return work.catch(() => undefined);
            },
            (errors) => {
              focusFirstInvalid(store, errors);
              resolve();
            }
          )();
        });
      },
      resetForm: () => store.reset(),
    };
  }, [store, disabled]);

  return <FormContext.Provider value={contextValue}>{children}</FormContext.Provider>;
};
