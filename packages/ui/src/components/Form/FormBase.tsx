import React from 'react';
import { View } from 'react-native';
import { factory } from '../../core/factory/factory';
import { useStyleProps } from '../../core/utils/spacing';
import { FormProvider, StoreFormProvider } from './FormContext';
import type { FormProps } from './types';

/**
 * Form root: provides values, validation and submission to the fields inside
 * it. It keeps its own state, or binds to a `useForm` object passed as `form`.
 */
export const FormBase = factory<{ props: FormProps; ref: View }>(
  (
    {
      form,
      initialValues,
      validationSchema,
      onSubmit,
      validate,
      disabled,
      validateOnChange,
      validateOnBlur,
      children,
      style,
      testID,
      ...spacing
    },
    ref
  ) => {
    const spacingStyles = useStyleProps(spacing);
    if (form) {
      // Store-backed: the `useForm` object is the source of truth.
      return (
        <StoreFormProvider form={form} validationSchema={validationSchema} onSubmit={onSubmit} disabled={disabled}>
          <View ref={ref} style={[spacingStyles, style]} testID={testID}>
            {children}
          </View>
        </StoreFormProvider>
      );
    }
    return (
      <FormProvider
        initialValues={initialValues}
        validationSchema={validationSchema}
        onSubmit={onSubmit}
        validate={validate}
        disabled={disabled}
        validateOnChange={validateOnChange}
        validateOnBlur={validateOnBlur}
      >
        <View ref={ref} style={[spacingStyles, style]} testID={testID}>
          {children}
        </View>
      </FormProvider>
    );
  },
  { displayName: 'Form', memo: false }
);
