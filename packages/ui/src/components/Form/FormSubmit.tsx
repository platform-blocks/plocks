import React from 'react';
import type { View } from 'react-native';
import { factory } from '../../core/factory/factory';
import { Button } from '../Button';
import { useInternalFormContext, useStoreSubmitState } from './FormContext';
import type { FormSubmitProps } from './types';

/** Submits the enclosing `Form`; disabled while submitting, disabled or invalid, and shows loading while submitting. */
export const FormSubmit = factory<{ props: FormSubmitProps; ref: View }>(
  ({ children, disabled, loading, ...buttonProps }, ref) => {
    const formContext = useInternalFormContext();
    // Store-backed: follow the store's submitting / valid state only.
    const fromStore = useStoreSubmitState(formContext?.store);
    const isSubmitting = formContext?.store ? !!fromStore.isSubmitting : formContext?.isSubmitting;
    const isValid = formContext?.store ? fromStore.isValid !== false : formContext?.isValid;

    const isDisabled = !!disabled || (!!formContext && (!!isSubmitting || formContext.disabled || !isValid));

    return (
      <Button
        ref={ref}
        {...buttonProps}
        loading={loading ?? isSubmitting}
        disabled={isDisabled}
        onPress={() => {
          formContext?.submitForm();
        }}
      >
        {children}
      </Button>
    );
  },
  { displayName: 'FormSubmit' }
);
