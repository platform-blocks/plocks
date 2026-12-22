import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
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
}

const FormContext = createContext<InternalFormContext | null>(null);
FormContext.displayName = 'FormContext';

/**
 * Returns the enclosing `Form`'s state and actions (`values`, `errors`,
 * `touched`, `isSubmitting`, `isValid`, `setFieldValue`, `getFieldProps`,
 * `submitForm`, `resetForm`, …) for custom fields and buttons, and throws
 * outside a `Form` — use `useOptionalFormContext()` for a non-throwing read.
 */
export const useFormContext = <T extends FormValues = FormValues,>(): FormContextValue<T> => {
  const context = useContext(FormContext);
  if (!context) {
    throw new Error('useFormContext must be used within a Form component');
  }
  return context as FormContextValue<T>;
};

/**
 * Returns the enclosing `Form`'s state and actions, or `null` outside one —
 * the non-throwing variant of `useFormContext()`, for inputs that bind to a
 * `Form` when there is one and work standalone otherwise.
 */
export const useOptionalFormContext = <T extends FormValues = FormValues,>(): FormContextValue<T> | null => {
  return useContext(FormContext) as FormContextValue<T> | null;
};

/** Keep the callbacks passed to an Input stable when a sibling field changes. */
export function useInputBinding(name: string | undefined) {
  const form = useContext(FormContext);
  const getHandlers = form?.getFieldHandlers;
  const handlers = useMemo(() => name && getHandlers ? getHandlers(name) : undefined, [getHandlers, name]);
  if (!form || !name || !handlers) return undefined;
  return {
    ...handlers,
    name,
    value: form.values[name] ?? '',
    error: form.touched[name] ? form.errors[name] || undefined : undefined,
  };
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
