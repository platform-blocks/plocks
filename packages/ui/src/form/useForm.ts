import { useMemo, useRef, useSyncExternalStore } from 'react';
import type { FormValues } from '../components/Form/types';
import { pathsRelate } from './paths';
import { createFormStore, type FormStore } from './store';
import type { UseFormOptions, UseFormReturn } from './types';

const stores = new WeakMap<object, FormStore>();

/** The store behind a form object (what the subscription hooks read). */
export function getFormStore<Values, Transformed>(form: UseFormReturn<Values, Transformed>): FormStore<Values, Transformed> {
  const store = stores.get(form);
  if (!store) throw new Error('Expected a form returned by useForm()');
  return store as unknown as FormStore<Values, Transformed>;
}

interface HostState {
  version: number;
  /** Paths whose binding the host (or a child using `form.getInputProps`) read. */
  tracked: Set<string>;
  controlled: boolean;
}

/**
 * Headless form state: values, validation, errors, touched / dirty tracking,
 * list helpers and input bindings, with nested paths (`user.address.city`,
 * `users.1.name`).
 *
 * Uncontrolled by default: values live in a store and a change re-renders only
 * what subscribes to that field. Bind inputs with `FormField` / `useFormField`
 * for per-field renders, or spread `form.getInputProps(path)` directly (the
 * calling component then follows that field).
 */
export function useForm<Values extends FormValues = FormValues, Transformed = Values>(
  options: UseFormOptions<Values, Transformed> = {}
): UseFormReturn<Values, Transformed> {
  const storeRef = useRef<FormStore<Values, Transformed> | null>(null);
  const hostRef = useRef<HostState | null>(null);
  if (!storeRef.current) storeRef.current = createFormStore(options);
  if (!hostRef.current) hostRef.current = { version: 0, tracked: new Set(), controlled: false };
  const store = storeRef.current;
  const host = hostRef.current;
  const mode = options.mode ?? 'uncontrolled';

  // The store reads options lazily, so handlers always see the latest ones.
  store.options = options as unknown as FormStore['options'];
  host.controlled = mode === 'controlled';
  store.onTrack = (path) => host.tracked.add(path);

  const [subscribe, getVersion] = useMemo(() => {
    const subscribeHost = (notify: () => void) =>
      store.subscribe((change) => {
        const relevant =
          host.controlled ||
          change.kind === 'errors' ||
          change.kind === 'submitting' ||
          (change.kind === 'values' && hasTracked(host.tracked, change.paths));
        if (!relevant) return;
        host.version++;
        notify();
      });
    return [subscribeHost, () => host.version] as const;
  }, [store, host]);

  const version = useSyncExternalStore(subscribe, getVersion, getVersion);
  const name = options.name;

  const form = useMemo(() => {
    const { options: _options, form: _form, onTrack: _onTrack, getErrors, getError: _getError, getValue: _getValue, getTouched: _getTouched, getSubmitting, isInitialized, inputProps, registerFieldRule: _registerFieldRule, peekFieldError: _peekFieldError, ...api } = store;
    const next = {
      ...api,
      name,
      mode,
      get values() {
        return store.getValues();
      },
      get errors() {
        return getErrors();
      },
      get submitting() {
        return getSubmitting();
      },
      get initialized() {
        return isInitialized();
      },
      getInputProps: (path: string, inputOptions?: Parameters<typeof inputProps>[1]) => inputProps(path, inputOptions, true),
    } as unknown as UseFormReturn<Values, Transformed>;
    stores.set(next, store as unknown as FormStore);
    return next;
    // A new object per store change the host listens to, so memoized children
    // that receive `form` re-render with it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store, name, mode, version]);
  store.form = form;
  return form;
}

function hasTracked(tracked: Set<string>, paths: readonly string[]): boolean {
  if (tracked.size === 0) return false;
  for (const path of tracked) {
    if (paths.some((changed) => pathsRelate(changed, path))) return true;
  }
  return false;
}
