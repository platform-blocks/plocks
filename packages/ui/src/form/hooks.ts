import { useCallback, useMemo, useSyncExternalStore } from 'react';
import type { ReactNode } from 'react';
import type { FormPath, PathValue } from './paths';
import type {
  FormErrors,
  FormFieldValidationResult,
  GetInputPropsReturn,
  FormInputType,
  FormStoreChange,
  GetInputPropsOptions,
  MaybePromise,
  SetFieldValueOptions,
  UseFormReturn,
} from './types';
import { getFormStore } from './useForm';

const VALUE: readonly FormStoreChange['kind'][] = ['values'];
const ERRORS: readonly FormStoreChange['kind'][] = ['errors'];
const TOUCHED: readonly FormStoreChange['kind'][] = ['touched'];
const DIRTY: readonly FormStoreChange['kind'][] = ['values', 'dirty'];
const SUBMITTING: readonly FormStoreChange['kind'][] = ['submitting'];

function useStoreValue<Values, Transformed, T>(
  form: UseFormReturn<Values, Transformed>,
  kinds: readonly FormStoreChange['kind'][],
  path: string | undefined,
  read: () => T
): T {
  const store = getFormStore(form);
  const subscribe = useCallback(
    (notify: () => void) => store.subscribe(notify, { path, kinds }),
    [store, path, kinds]
  );
  return useSyncExternalStore(subscribe, read, read);
}

/**
 * The live value at `path`: re-renders the calling component only when that
 * value changes (works in both modes).
 */
export function useWatchValue<Values, Transformed, P extends FormPath<Values>>(
  form: UseFormReturn<Values, Transformed>,
  path: P
): PathValue<Values, P> {
  const store = getFormStore(form);
  return useStoreValue(form, VALUE, path, () => store.getValue(path)) as PathValue<Values, P>;
}

/** Whether the form (or the field at `path`) is dirty; re-renders when that flips. */
export function useDirty<Values, Transformed>(form: UseFormReturn<Values, Transformed>, path?: FormPath<Values>): boolean {
  const store = getFormStore(form);
  return useStoreValue(form, DIRTY, path, () => store.isDirty(path));
}

/** Whether the form (or the field at `path`) is touched; re-renders when that flips. */
export function useTouched<Values, Transformed>(form: UseFormReturn<Values, Transformed>, path?: FormPath<Values>): boolean {
  const store = getFormStore(form);
  return useStoreValue(form, TOUCHED, path, () => store.isTouched(path));
}

/** The form's errors; re-renders when any error changes. */
export function useFormErrors<Values, Transformed>(form: UseFormReturn<Values, Transformed>): FormErrors {
  const store = getFormStore(form);
  return useStoreValue(form, ERRORS, undefined, store.getErrors);
}

/** The form's `submitting` flag; re-renders when it flips. */
export function useSubmitting<Values, Transformed>(form: UseFormReturn<Values, Transformed>): boolean {
  const store = getFormStore(form);
  return useStoreValue(form, SUBMITTING, undefined, store.getSubmitting);
}

/** A field's reactive state and bindings, from `useFormField` / `FormField`. */
export interface UseFormFieldReturn<V = unknown, T extends FormInputType = 'input'> {
  /** The field's dotted path. */
  name: string;
  /** Current value. */
  value: V;
  /** Current error. */
  error: ReactNode;
  /** Whether the field has been focused or blurred. */
  touched: boolean;
  /** Whether the field differs from its initial value. */
  dirty: boolean;
  /** Props to spread onto the input. */
  inputProps: GetInputPropsReturn<V, T>;
  /** Writes the value. */
  setValue: (value: V | ((previous: V) => V), options?: SetFieldValueOptions) => void;
  /** Sets the field's error (`null` clears it). */
  setError: (error: ReactNode) => void;
  /** Validates the field and stores its error. */
  validate: () => MaybePromise<FormFieldValidationResult>;
  /** Focuses the field's input. Returns whether something was focused. */
  focus: () => boolean;
}

/**
 * Subscribes the calling component to one field: its value, error, touched and
 * dirty state, plus the input binding. Typing in the field re-renders only
 * this component, not the one that called `useForm`.
 */
export function useFormField<Values, Transformed, P extends FormPath<Values>, T extends FormInputType = 'input'>(
  form: UseFormReturn<Values, Transformed>,
  path: P,
  options: GetInputPropsOptions<T> = {}
): UseFormFieldReturn<PathValue<Values, P>, T> {
  const store = getFormStore(form);
  const { type, withError, withFocus } = options;
  const value = useStoreValue(form, VALUE, path, () => store.getValue(path));
  const error = useStoreValue(form, ERRORS, path, () => store.getError(path));
  const touched = useStoreValue(form, TOUCHED, path, () => store.isTouched(path));
  const dirty = useStoreValue(form, DIRTY, path, () => store.isDirty(path));

  return useMemo(() => {
    const field = store.getField(path);
    return {
      name: path,
      value,
      error,
      touched,
      dirty,
      inputProps: store.inputProps(path, { type, withError, withFocus }, false),
      setValue: field.setValue,
      setError: field.setError,
      validate: field.validate,
      focus: field.focus,
    } as unknown as UseFormFieldReturn<PathValue<Values, P>, T>;
    // `value` and `error` are inputs: the binding is rebuilt when they change.
  }, [store, path, type, withError, withFocus, value, error, touched, dirty]);
}
