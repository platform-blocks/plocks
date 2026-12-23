import { createContext, useContext } from 'react';
import type { ReactNode } from 'react';
import type { FormValues } from '../components/Form/types';
import type { UseFormOptions, UseFormReturn } from './types';
import { useForm } from './useForm';

export interface FormProviderProps<Values, Transformed = Values> {
  /** The form to share. */
  form: UseFormReturn<Values, Transformed>;
  children: ReactNode;
}

/**
 * Creates a typed provider / hook pair for sharing one form across components:
 *
 * ```tsx
 * const [FormProvider, useFormContext, useForm] = createFormContext<Values>();
 * ```
 *
 * `useForm` is the regular hook typed for `Values`; `useFormContext` returns
 * the provided form and throws outside the provider.
 */
export function createFormContext<Values extends FormValues, Transformed = Values>() {
  const Context = createContext<UseFormReturn<Values, Transformed> | null>(null);
  Context.displayName = 'UseFormContext';

  function FormProvider({ form, children }: FormProviderProps<Values, Transformed>) {
    return <Context.Provider value={form}>{children}</Context.Provider>;
  }

  function useFormContext(): UseFormReturn<Values, Transformed> {
    const form = useContext(Context);
    if (!form) throw new Error('useFormContext must be used within its FormProvider');
    return form;
  }

  const useTypedForm = (options?: UseFormOptions<Values, Transformed>) => useForm<Values, Transformed>(options);

  return [FormProvider, useFormContext, useTypedForm] as const;
}
