import type { ReactNode } from 'react';
import { Platform } from 'react-native';
import type { FormValues } from '../components/Form/types';
import { getPath, isEqual, isPathUnder, joinPath, omitPath, pathsRelate, remapListKeys, setPath, splitPath } from './paths';
import { isStandardSchema, schemaResolver } from './resolvers';
import type {
  FormErrors,
  FormFieldHandle,
  FormFieldValidationResult,
  FormInputType,
  FormRule,
  FormStatus,
  FormStoreChange,
  FormSubscribeOptions,
  FormValidationResult,
  FormWatchPayload,
  GetInputPropsOptions,
  MaybePromise,
  SetFieldValueOptions,
  UseFormOptions,
  UseFormReturn,
} from './types';
import { formRootRule, isError, isPromiseLike, runRule } from './validators';

type Listener = (change: FormStoreChange) => void;
type AnyRule = FormRule<unknown, unknown>;
type RulesNode = { [key: string]: RulesNode | AnyRule | undefined; [formRootRule]?: AnyRule };
type Updater<T> = T | ((current: T) => T);
type Pending = [path: string, result: ReactNode | Promise<ReactNode>];

interface FieldHandlers {
  onChange: (valueOrEvent: unknown) => void;
  onBlur: () => void;
  onFocus: () => void;
}

const isRule = (node: unknown): node is AnyRule => typeof node === 'function' || Array.isArray(node);
const isIndex = (segment: string) => /^\d+$/.test(segment);
const resolve = <T,>(next: Updater<T>, current: T): T =>
  typeof next === 'function' ? (next as (current: T) => T)(current) : next;

function cleanErrors(errors: FormErrors | null | undefined): FormErrors {
  const clean: FormErrors = {};
  if (!errors) return clean;
  for (const key of Object.keys(errors)) {
    if (isError(errors[key])) clean[key] = errors[key];
  }
  return clean;
}

function changedKeys<T>(previous: Record<string, T>, next: Record<string, T>): string[] {
  const keys = new Set([...Object.keys(previous), ...Object.keys(next)]);
  return [...keys].filter((key) => !Object.is(previous[key], next[key]));
}

function matchesPattern(setting: boolean | readonly string[] | undefined, path: string): boolean {
  if (!setting) return false;
  if (setting === true) return true;
  const segments = splitPath(path);
  return setting.some((pattern) => {
    const parts = splitPath(pattern);
    return (
      parts.length === segments.length &&
      parts.every((part, index) => part === segments[index] || (part === '*' && isIndex(segments[index])))
    );
  });
}

const FOCUSABLE = 'input, textarea, select, button, [tabindex], [contenteditable="true"]';

interface FocusableNode {
  focus?: () => void;
  matches?: (selector: string) => boolean;
  querySelector?: (selector: string) => FocusableNode | null;
}

function focusNode(node: unknown): boolean {
  if (node === null || typeof node !== 'object') return false;
  let target = node as FocusableNode;
  if (Platform.OS === 'web' && typeof target.matches === 'function' && typeof target.querySelector === 'function') {
    // A wrapper element (a field's root view): focus the first focusable inside it.
    if (!target.matches(FOCUSABLE)) target = target.querySelector(FOCUSABLE) ?? target;
  }
  if (typeof target.focus !== 'function') return false;
  target.focus();
  return true;
}

function eventValue(input: unknown, key: 'text' | 'checked'): unknown {
  if (input === null || typeof input !== 'object') return input;
  const event = input as { nativeEvent?: Record<string, unknown> | null; target?: Record<string, unknown> | null };
  const native = event.nativeEvent;
  if (native && typeof native === 'object') {
    if (key === 'text' && typeof native.text === 'string') return native.text;
    if (key === 'checked' && typeof native.value === 'boolean') return native.value;
    if (key === 'checked' && typeof native.checked === 'boolean') return native.checked;
  }
  const target = event.target;
  if (target && typeof target === 'object') {
    if (key === 'text' && 'value' in target) return target.value;
    if (key === 'checked' && typeof target.checked === 'boolean') return target.checked;
  }
  return input;
}

function toNumber(input: unknown): unknown {
  const value = eventValue(input, 'text');
  if (typeof value !== 'string') return value ?? undefined;
  if (value.trim() === '') return undefined;
  const parsed = Number(value);
  return Number.isNaN(parsed) ? undefined : parsed;
}

/** `preventDefault()` on a web event, when given one. */
export function preventDefault(event: unknown): void {
  if (event !== null && typeof event === 'object') {
    const candidate = event as { preventDefault?: unknown };
    if (typeof candidate.preventDefault === 'function') candidate.preventDefault();
  }
}

/** The form's state container and imperative API. `useForm` creates one and keeps it for the component's lifetime. */
export interface FormStore<Values = FormValues, Transformed = Values>
  extends Omit<UseFormReturn<Values, Transformed>, 'values' | 'errors' | 'submitting' | 'initialized' | 'name' | 'mode' | 'getInputProps'> {
  /** The latest options (replaced on every render of `useForm`). */
  options: UseFormOptions<FormValues, unknown>;
  /** The form object handed to `enhanceGetInputProps`. */
  form: UseFormReturn<Values, Transformed> | null;
  /** Called with each path whose binding is read through `form.getInputProps` / a field handle. */
  onTrack: ((path: string) => void) | null;
  getErrors: () => FormErrors;
  getError: (path: string) => ReactNode;
  getValue: (path: string) => unknown;
  getTouched: () => FormStatus;
  getSubmitting: () => boolean;
  isInitialized: () => boolean;
  /** Builds a field's input binding. `track` reports the read to `onTrack`. */
  inputProps: (path: string, options?: GetInputPropsOptions, track?: boolean) => Record<string, unknown>;
  /**
   * Adds a rule for `path` on top of the `validate` option (how `<Form form>`
   * applies `validationSchema` and `Form.Field`'s `validation`). `read` is
   * called at validation time and may return `undefined` for "no rule right
   * now". The `validate` option's error for a path wins over an added rule's.
   * Returns the unregister function.
   */
  registerFieldRule: (path: string, read: () => FormRule<unknown, unknown> | undefined) => () => void;
  /** Validates one field without storing the result. */
  peekFieldError: (path: string) => MaybePromise<ReactNode>;
}

export function createFormStore<Values extends FormValues, Transformed = Values>(
  initialOptions: UseFormOptions<Values, Transformed>
): FormStore<Values, Transformed> {
  let values = (initialOptions.initialValues ?? {}) as FormValues;
  let initialValues = values;
  /** What dirty state compares against (the initial values until `resetDirty`). */
  let baseline = values;
  let errors = cleanErrors(initialOptions.initialErrors);
  let touched: FormStatus = initialOptions.initialTouched ?? {};
  let dirty: FormStatus = initialOptions.initialDirty ?? {};
  let submitting = false;
  let submitLocked = false;
  let initialized = false;

  /** Bumped by reset / initialize / validate, so older async results are not stored. */
  let epoch = 0;
  const fieldTickets = new Map<string, number>();

  const listeners = new Set<{ listener: Listener; options: FormSubscribeOptions }>();
  const nodes = new Map<string, unknown>();
  const refs = new Map<string, (node: unknown) => void>();
  const handlers = new Map<string, FieldHandlers>();
  const fields = new Map<string, FormFieldHandle>();
  /** Rules added per path by `registerFieldRule`. */
  const fieldRules = new Map<string, Set<() => AnyRule | undefined>>();

  const emit = (kind: FormStoreChange['kind'], paths: readonly string[], silent = false) => {
    if (paths.length === 0) return;
    const change: FormStoreChange = silent ? { kind, paths, silent } : { kind, paths };
    for (const { listener, options } of [...listeners]) {
      if (silent && !options.includeSilent) continue;
      if (options.kinds && !options.kinds.includes(kind)) continue;
      const { path } = options;
      if (path !== undefined && !paths.some((changed) => pathsRelate(changed, path))) continue;
      listener(change);
    }
  };

  const subscribe = (listener: Listener, options: FormSubscribeOptions = {}) => {
    const entry = { listener, options };
    listeners.add(entry);
    return () => {
      listeners.delete(entry);
    };
  };

  // ---- errors -------------------------------------------------------------

  const commitErrors = (next: FormErrors) => {
    const paths = changedKeys(errors, next);
    if (paths.length === 0) return;
    errors = next;
    emit('errors', paths);
  };

  const setErrors = (next: Updater<FormErrors>) => commitErrors(cleanErrors(resolve(next, errors)));

  const storeFieldError = (path: string, error: ReactNode) => {
    if (isError(error)) {
      if (!Object.is(errors[path], error)) commitErrors({ ...errors, [path]: error });
    } else if (path in errors) {
      const next = { ...errors };
      delete next[path];
      commitErrors(next);
    }
  };

  const invalidateField = (path: string) => fieldTickets.set(path, (fieldTickets.get(path) ?? 0) + 1);

  const setFieldError = (path: string, error: ReactNode) => {
    invalidateField(path);
    storeFieldError(path, error);
  };

  const clearErrors = () => commitErrors({});
  const clearFieldError = (path: string) => setFieldError(path, null);

  // ---- touched / dirty ----------------------------------------------------

  const commitTouched = (next: FormStatus) => {
    const paths = changedKeys(touched, next);
    if (paths.length === 0) return;
    touched = next;
    emit('touched', paths);
  };

  const commitDirty = (next: FormStatus) => {
    const paths = changedKeys(dirty, next);
    if (paths.length === 0) return;
    dirty = next;
    emit('dirty', paths);
  };

  const touch = (path: string) => {
    if (!touched[path]) commitTouched({ ...touched, [path]: true });
  };

  const isTouched = (path?: string) => {
    for (const key of Object.keys(touched)) {
      if (touched[key] && (path === undefined || isPathUnder(key, path))) return true;
    }
    return false;
  };

  const isDirty = (path?: string) => {
    const target = path ?? '';
    if (target in dirty) return dirty[target];
    for (const key of Object.keys(dirty)) {
      if (dirty[key] && isPathUnder(key, target)) return true;
    }
    return !isEqual(getPath(values, target), getPath(baseline, target));
  };

  /** A written field goes back to being compared with the initial values. */
  const dropDirtyFlags = (path: string) => {
    let next = dirty;
    for (const key of Object.keys(dirty)) {
      if (pathsRelate(key, path)) {
        if (next === dirty) next = { ...dirty };
        delete next[key];
      }
    }
    if (next !== dirty) dirty = next;
  };

  // ---- validation ---------------------------------------------------------

  const validateOption = () => store.options.validate as unknown;

  const collect = (node: unknown, value: unknown, path: string, out: Pending[]) => {
    if (node === undefined || node === null) return;
    if (isRule(node)) {
      out.push([path, runRule(node, value, values, path)]);
      return;
    }
    if (typeof node !== 'object') return;
    const record = node as RulesNode;
    const root = record[formRootRule];
    if (root) out.push([path, runRule(root, value, values, path)]);
    const visit = (item: unknown, itemPath: string) => {
      for (const key of Object.keys(record)) {
        collect(record[key], (item as Record<string, unknown> | null | undefined)?.[key], joinPath(itemPath, key), out);
      }
    };
    if (Array.isArray(value)) value.forEach((item, index) => visit(item, joinPath(path, index)));
    else visit(value, path);
  };

  const settle = (pending: Pending[]): MaybePromise<FormErrors> => {
    const build = (results: ReactNode[]) => {
      const found: FormErrors = {};
      results.forEach((result, index) => {
        // A root rule and a field rule can share a path: the first error wins.
        if (isError(result) && !(pending[index][0] in found)) found[pending[index][0]] = result;
      });
      return found;
    };
    return pending.some(([, result]) => isPromiseLike(result))
      ? Promise.all(pending.map(([, result]) => result)).then(build)
      : build(pending.map(([, result]) => result as ReactNode));
  };

  const registerFieldRule = (path: string, read: () => AnyRule | undefined) => {
    let readers = fieldRules.get(path);
    if (!readers) fieldRules.set(path, (readers = new Set()));
    readers.add(read);
    return () => {
      const current = fieldRules.get(path);
      if (!current) return;
      current.delete(read);
      if (current.size === 0) fieldRules.delete(path);
    };
  };

  /** Runs the registered rules of `path` (all paths without one), in registration order. */
  const collectFieldRules = (path?: string): Pending[] => {
    const out: Pending[] = [];
    const run = (target: string, readers: Set<() => AnyRule | undefined> | undefined) => {
      if (!readers) return;
      for (const read of readers) {
        const rule = read();
        if (rule) out.push([target, runRule(rule, getPath(values, target), values, target)]);
      }
    };
    if (path !== undefined) run(path, fieldRules.get(path));
    else fieldRules.forEach((readers, target) => run(target, readers));
    return out;
  };

  const computeErrors = (): MaybePromise<FormErrors> => {
    const base = computeOptionErrors();
    if (fieldRules.size === 0) return base;
    const pending = collectFieldRules();
    if (pending.length === 0) return base;
    const extra = settle(pending);
    const merge = (fromOption: FormErrors, fromFields: FormErrors): FormErrors => ({ ...fromFields, ...fromOption });
    return isPromiseLike<FormErrors>(base) || isPromiseLike<FormErrors>(extra)
      ? Promise.all([base, extra]).then(([fromOption, fromFields]) => merge(fromOption, fromFields))
      : merge(base, extra);
  };

  const computeOptionErrors = (): MaybePromise<FormErrors> => {
    const validate = validateOption();
    if (!validate) return {};
    if (isStandardSchema(validate)) {
      const result = schemaResolver(validate)(values);
      return isPromiseLike<FormErrors>(result) ? Promise.resolve(result).then(cleanErrors) : cleanErrors(result);
    }
    if (typeof validate === 'function') {
      const result = (validate as (values: FormValues) => MaybePromise<FormErrors>)(values);
      return isPromiseLike<FormErrors>(result) ? Promise.resolve(result).then(cleanErrors) : cleanErrors(result);
    }
    const pending: Pending[] = [];
    collect(validate, values, '', pending);
    return settle(pending);
  };

  /** The rule that applies to exactly `path` in a rules record. */
  const findRule = (path: string): AnyRule | undefined => {
    let node: unknown = validateOption();
    let cursor: unknown = values;
    let atItem = false;
    for (const segment of splitPath(path)) {
      if (node === undefined || node === null || isRule(node)) return undefined;
      if (Array.isArray(cursor) && isIndex(segment)) {
        // A list's record applies to every item: the index does not descend.
        atItem = true;
      } else {
        node = (node as RulesNode)[segment];
        atItem = false;
      }
      cursor = (cursor as Record<string, unknown> | null | undefined)?.[segment];
    }
    if (isRule(node)) return node;
    if (node && typeof node === 'object' && !atItem) return (node as RulesNode)[formRootRule];
    return undefined;
  };

  const computeFieldError = (path: string): MaybePromise<ReactNode> => {
    const base = computeOptionFieldError(path);
    if (!fieldRules.has(path)) return base;
    const fromFields = (): MaybePromise<ReactNode> => {
      const pending = collectFieldRules(path);
      if (pending.length === 0) return null;
      const found = settle(pending);
      return isPromiseLike<FormErrors>(found) ? Promise.resolve(found).then((all) => all[path] ?? null) : (found[path] ?? null);
    };
    return isPromiseLike<ReactNode>(base)
      ? Promise.resolve(base).then((error) => (isError(error) ? error : fromFields()))
      : isError(base)
        ? base
        : fromFields();
  };

  const computeOptionFieldError = (path: string): MaybePromise<ReactNode> => {
    const validate = validateOption();
    if (!validate) return null;
    if (isStandardSchema(validate) || typeof validate === 'function') {
      const all = computeOptionErrors();
      return isPromiseLike<FormErrors>(all) ? Promise.resolve(all).then((found) => found[path] ?? null) : (all[path] ?? null);
    }
    const rule = findRule(path);
    if (!rule) return null;
    const result = runRule(rule, getPath(values, path), values, path);
    const normalize = (error: ReactNode) => (isError(error) ? error : null);
    return isPromiseLike<ReactNode>(result) ? Promise.resolve(result).then(normalize) : normalize(result);
  };

  const validate = (): MaybePromise<FormValidationResult> => {
    const ticket = ++epoch;
    const finish = (found: FormErrors): FormValidationResult => {
      if (ticket === epoch) commitErrors(found);
      return { hasErrors: Object.keys(found).length > 0, errors: found };
    };
    const result = computeErrors();
    return isPromiseLike<FormErrors>(result) ? Promise.resolve(result).then(finish) : finish(result);
  };

  const validateField = (path: string): MaybePromise<FormFieldValidationResult> => {
    const startedAt = epoch;
    const ticket = invalidateField(path).get(path);
    const finish = (error: ReactNode): FormFieldValidationResult => {
      if (startedAt === epoch && fieldTickets.get(path) === ticket) storeFieldError(path, error);
      return { hasError: isError(error), error };
    };
    const result = computeFieldError(path);
    return isPromiseLike<ReactNode>(result) ? Promise.resolve(result).then(finish) : finish(result);
  };

  const isValid = (path?: string): MaybePromise<boolean> => {
    if (path !== undefined) {
      const result = computeFieldError(path);
      return isPromiseLike<ReactNode>(result) ? Promise.resolve(result).then((error) => !isError(error)) : !isError(result);
    }
    const result = computeErrors();
    const empty = (found: FormErrors) => Object.keys(found).length === 0;
    return isPromiseLike<FormErrors>(result) ? Promise.resolve(result).then(empty) : empty(result);
  };

  /** Async validation triggered by typing or blurring: nobody awaits it, so a failing rule must not become an unhandled rejection. */
  const validateInBackground = (path: string) => {
    const result = validateField(path);
    if (isPromiseLike(result)) Promise.resolve(result).catch(() => undefined);
  };

  // ---- values -------------------------------------------------------------

  const commitValues = (next: FormValues, paths: readonly string[], silent = false) => {
    const previous = values;
    if (next === previous) return false;
    values = next;
    emit('values', paths, silent);
    store.options.onValuesChange?.(next, previous);
    return true;
  };

  const setFieldValue = (path: string, value: unknown, options?: SetFieldValueOptions) => {
    const previous = getPath(values, path);
    const next = typeof value === 'function' ? (value as (previous: unknown) => unknown)(previous) : value;
    if (Object.is(previous, next)) return;
    invalidateField(path);
    dropDirtyFlags(path);
    commitValues(setPath(values, path, next), [path], options?.forceUpdate === false);
    if (matchesPattern(store.options.validateInputOnChange, path)) validateInBackground(path);
    else if (store.options.clearInputErrorOnChange !== false) storeFieldError(path, null);
  };

  const setValues = (next: Updater<Partial<FormValues>>) => {
    const partial = typeof next === 'function' ? next(values) : next;
    const paths = Object.keys(partial).filter((key) => !Object.is(values[key], partial[key]));
    if (paths.length === 0) return;
    paths.forEach(dropDirtyFlags);
    commitValues({ ...values, ...partial }, paths);
    if (store.options.clearInputErrorOnChange !== false) clearErrors();
  };

  const restore = (next: FormValues) => {
    epoch++;
    fieldTickets.clear();
    initialValues = next;
    baseline = next;
    const previous = values;
    values = next;
    errors = {};
    touched = {};
    dirty = {};
    emit('values', ['']);
    emit('errors', ['']);
    emit('touched', ['']);
    emit('dirty', ['']);
    if (previous !== next) store.options.onValuesChange?.(next, previous);
  };

  const setInitialValues = (next: FormValues) => {
    initialValues = next;
    baseline = next;
    emit('dirty', ['']);
  };

  const initialize = (next: FormValues) => {
    if (initialized) return;
    initialized = true;
    restore(next);
  };

  const reset = () => restore(initialValues);

  const resetField = (path: string) => {
    invalidateField(path);
    dropDirtyFlags(path);
    commitValues(setPath(values, path, getPath(initialValues, path)), [path]);
    commitErrors(omitPath(errors, path));
    commitTouched(omitPath(touched, path));
  };

  const setTouched = (next: Updater<FormStatus>) => commitTouched(resolve(next, touched));
  const setDirty = (next: Updater<FormStatus>) => commitDirty(resolve(next, dirty));
  const resetTouched = () => commitTouched({});
  const resetDirty = (next?: FormValues) => {
    baseline = next ?? values;
    dirty = {};
    emit('dirty', ['']);
  };

  // ---- lists --------------------------------------------------------------

  const readList = (path: string): unknown[] => {
    const list = getPath(values, path);
    return Array.isArray(list) ? list : [];
  };

  const writeList = (path: string, list: unknown[], mapIndex: ((index: number) => number | null) | null) => {
    if (mapIndex) {
      commitErrors(remapListKeys(errors, path, mapIndex));
      commitTouched(remapListKeys(touched, path, mapIndex));
      commitDirty(remapListKeys(dirty, path, mapIndex));
    }
    commitValues(setPath(values, path, list), [path]);
  };

  const insertListItem = (path: string, item: unknown, index?: number) => {
    const list = readList(path);
    const at = index === undefined ? list.length : Math.max(0, Math.min(index, list.length));
    const next = list.slice();
    next.splice(at, 0, item);
    writeList(path, next, (current) => (current >= at ? current + 1 : current));
  };

  const removeListItem = (path: string, index: number) => {
    const list = readList(path);
    if (index < 0 || index >= list.length) return;
    writeList(
      path,
      list.filter((_, current) => current !== index),
      (current) => (current === index ? null : current > index ? current - 1 : current)
    );
  };

  const reorderListItem = (path: string, { from, to }: { from: number; to: number }) => {
    const list = readList(path);
    if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) return;
    const next = list.slice();
    next.splice(to, 0, next.splice(from, 1)[0]);
    writeList(path, next, (current) => {
      if (current === from) return to;
      if (from < to && current > from && current <= to) return current - 1;
      if (from > to && current >= to && current < from) return current + 1;
      return current;
    });
  };

  const replaceListItem = (path: string, index: number, item: unknown) => {
    const list = readList(path);
    if (index < 0 || index >= list.length) return;
    const next = list.slice();
    next[index] = item;
    commitErrors(omitPath(errors, joinPath(path, index)));
    writeList(path, next, null);
  };

  // ---- inputs -------------------------------------------------------------

  const refFor = (path: string) => {
    let ref = refs.get(path);
    if (!ref) {
      ref = (node: unknown) => {
        if (node === null || node === undefined) nodes.delete(path);
        else nodes.set(path, node);
      };
      refs.set(path, ref);
    }
    return ref;
  };

  const handlersFor = (path: string, type: FormInputType): FieldHandlers => {
    const key = `${type}:${path}`;
    let entry = handlers.get(key);
    if (!entry) {
      const read =
        type === 'checkbox' || type === 'switch'
          ? (input: unknown) => eventValue(input, 'checked')
          : type === 'number'
            ? toNumber
            : type === 'select'
              ? (input: unknown) => input
              : (input: unknown) => eventValue(input, 'text');
      entry = {
        onChange: (input) => setFieldValue(path, read(input)),
        onFocus: () => touch(path),
        onBlur: () => {
          touch(path);
          if (matchesPattern(store.options.validateInputOnBlur, path)) validateInBackground(path);
        },
      };
      handlers.set(key, entry);
    }
    return entry;
  };

  const inputProps = (path: string, options: GetInputPropsOptions = {}, track = true): Record<string, unknown> => {
    if (track) store.onTrack?.(path);
    const { type = 'input', withError = true, withFocus = true } = options;
    const entry = handlersFor(path, type);
    const value = getPath(values, path);
    const props: Record<string, unknown> = {};
    if (type === 'checkbox' || type === 'switch') {
      props.checked = Boolean(value);
    } else if (type === 'input') {
      props.value = value ?? '';
      props.onChangeText = entry.onChange;
    } else {
      props.value = value;
    }
    props.onChange = entry.onChange;
    props.onBlur = entry.onBlur;
    if (withFocus) props.onFocus = entry.onFocus;
    if (withError) props.error = errors[path];
    props.ref = refFor(path);
    const enhance = store.options.enhanceGetInputProps;
    if (enhance && store.form) {
      Object.assign(props, enhance({ inputProps: props, field: path, options, form: store.form as UseFormReturn<FormValues, unknown> }));
    }
    return props;
  };

  const focusInput = (path: string) => focusNode(nodes.get(path));
  const getInputNode = (path: string) => nodes.get(path) ?? null;

  const getField = (path: string): FormFieldHandle => {
    let field = fields.get(path);
    if (!field) {
      field = {
        path,
        get value() {
          return getPath(values, path);
        },
        get error() {
          return errors[path];
        },
        getValue: () => getPath(values, path),
        setValue: (value, options) => setFieldValue(path, value, options),
        setError: (error) => setFieldError(path, error),
        clearError: () => clearFieldError(path),
        isDirty: () => isDirty(path),
        isTouched: () => isTouched(path),
        validate: () => validateField(path),
        reset: () => resetField(path),
        focus: () => focusInput(path),
        getInputProps: ((options?: GetInputPropsOptions) => inputProps(path, options)) as unknown as FormFieldHandle['getInputProps'],
      };
      fields.set(path, field);
    }
    return field;
  };

  // ---- submit -------------------------------------------------------------

  const setSubmitting = (next: boolean) => {
    if (submitting === next) return;
    submitting = next;
    emit('submitting', ['']);
  };

  const getTransformedValues = (input?: FormValues) => {
    const source = input ?? values;
    const transform = store.options.transformValues;
    return (transform ? transform(source) : source) as Transformed;
  };

  const onSubmit: FormStore<Values, Transformed>['onSubmit'] = (handleValid, handleInvalid) => (event) => {
    preventDefault(event);
    // One submit at a time: a second press while validation or the handler is pending is ignored.
    if (submitLocked) return;
    const release = () => {
      submitLocked = false;
      setSubmitting(false);
    };
    const proceed = (result: FormValidationResult): unknown => {
      if (result.hasErrors) {
        handleInvalid?.(result.errors, values as Values, event);
        return undefined;
      }
      return handleValid?.(getTransformedValues(), event);
    };
    const hold = (work: PromiseLike<unknown>) => {
      submitLocked = true;
      setSubmitting(true);
      // Not caught here: a rejected handler should surface like any unhandled rejection.
      void Promise.resolve(work).finally(release);
    };
    const result = validate();
    if (isPromiseLike<FormValidationResult>(result)) {
      hold(Promise.resolve(result).then(proceed));
      return;
    }
    const outcome = proceed(result);
    if (isPromiseLike(outcome)) hold(outcome);
  };

  const onReset = (event?: unknown) => {
    preventDefault(event);
    reset();
  };

  const watch = (path: string, callback: (payload: FormWatchPayload) => void) => {
    let previousValue = getPath(values, path);
    return subscribe(
      () => {
        const value = getPath(values, path);
        if (Object.is(value, previousValue)) return;
        const payload = { previousValue, value, touched: isTouched(path), dirty: isDirty(path) };
        previousValue = value;
        callback(payload);
      },
      { path, kinds: ['values'], includeSilent: true }
    );
  };

  const store = {
    options: initialOptions as unknown as UseFormOptions<FormValues, unknown>,
    form: null,
    onTrack: null,
    getValues: () => values,
    getInitialValues: () => initialValues,
    getTransformedValues,
    getErrors: () => errors,
    getError: (path: string) => errors[path],
    getValue: (path: string) => getPath(values, path),
    getTouched: () => touched,
    getSubmitting: () => submitting,
    isInitialized: () => initialized,
    setValues,
    setFieldValue,
    setInitialValues,
    initialize,
    reset,
    resetField,
    setErrors,
    setFieldError,
    clearErrors,
    clearFieldError,
    validate,
    validateField,
    isValid,
    isDirty,
    isTouched,
    setTouched,
    setDirty,
    resetTouched,
    resetDirty,
    insertListItem,
    removeListItem,
    reorderListItem,
    replaceListItem,
    inputProps,
    registerFieldRule,
    peekFieldError: computeFieldError,
    getField,
    focusInput,
    getInputNode,
    onSubmit,
    onReset,
    setSubmitting,
    watch,
    subscribe,
  } as unknown as FormStore<Values, Transformed>;

  return store;
}
