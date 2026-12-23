import type React from 'react';
import type { View } from 'react-native';
import type { FormProps, FormValues } from './types';
import { withStatics } from '../../core/factory/factory';
import { FormBase } from './FormBase';
import { FormError } from './FormError';
import { FormField } from './FormField';
import { FormInput } from './FormInput';
import { FormLabel } from './FormLabel';
import { FormSubmit } from './FormSubmit';

const CompoundForm = withStatics(FormBase, {
  Field: FormField,
  Input: FormInput,
  Label: FormLabel,
  Error: FormError,
  Submit: FormSubmit,
});

/** Values are inferred from initialValues; hooks can opt into the same shape. */
export const Form = CompoundForm as unknown as {
  <T extends FormValues = FormValues, Submitted = T>(props: FormProps<T, Submitted> & React.RefAttributes<View>): React.ReactElement | null;
} & Pick<typeof CompoundForm, 'Field' | 'Input' | 'Label' | 'Error' | 'Submit'>;

export { FormField, FormInput, FormLabel, FormError, FormSubmit };

export type {
  FormProps,
  FormFieldProps,
  FormFieldStylesNames,
  FormFieldDependency,
  FormFieldBinding,
  FormInputProps,
  FormLabelProps,
  FormErrorProps,
  FormSubmitProps,
  FormValues,
  ValidationSchema,
  FormContextValue,
} from './types';

export { useFormContext, useOptionalFormContext } from './FormContext';
