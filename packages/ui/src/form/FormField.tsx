import type { ReactNode } from 'react';
import type { FormPath, PathValue } from './paths';
import { useFormField, type UseFormFieldReturn } from './hooks';
import type { FormInputType, GetInputPropsOptions, UseFormReturn } from './types';

export interface FormFieldProps<Values, Transformed, P extends FormPath<Values>, T extends FormInputType = 'input'>
  extends GetInputPropsOptions<T> {
  /** The form from `useForm` (or `useFormContext`). */
  form: UseFormReturn<Values, Transformed>;
  /** Dotted path of the field (`email`, `user.address.city`, `users.1.name`). */
  name: P;
  /** Renders the field: spread `field.inputProps` onto the input. */
  children: (field: UseFormFieldReturn<PathValue<Values, P>, T>) => ReactNode;
}

/**
 * Subscribes to one field of a `useForm` form and renders it through a render
 * prop, so a change to the field re-renders only this component.
 *
 * ```tsx
 * <FormField form={form} name="email">
 *   {(field) => <Input label="Email" {...field.inputProps} />}
 * </FormField>
 * ```
 */
export function FormField<Values, Transformed, P extends FormPath<Values>, T extends FormInputType = 'input'>({
  form,
  name,
  type,
  withError,
  withFocus,
  children,
}: FormFieldProps<Values, Transformed, P, T>) {
  const field = useFormField(form, name, { type, withError, withFocus });
  return <>{children(field)}</>;
}
