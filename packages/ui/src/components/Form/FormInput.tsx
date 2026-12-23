import React, { useMemo } from 'react';
import type { TextInput } from 'react-native';
import { factory } from '../../core/factory/factory';
import { useMergedRef } from '../../core/utils/mergeRefs';
import { Input } from '../Input/Input';
import type { ExtendedTextInputProps } from '../Input/types';
import { useFieldContext } from '../_internal/Field/Field';
import { useFormFieldContext, useInputBinding } from './FormContext';
import type { FormInputProps } from './types';

/**
 * An `Input` bound to a form field: value, change, blur (touch + validation)
 * and error come from the enclosing `Form` for `name` (or the enclosing
 * `Form.Field`'s name). Outside a form it is a plain `Input`.
 */
export const FormInput = factory<{ props: FormInputProps; ref: TextInput }>(
  ({ name: nameProp, disabled, required, textInputProps, ...inputProps }, ref) => {
    const fieldContext = useFormFieldContext();
    // Inside a labelled Form.Field the frame shows the label and the error.
    const framed = useFieldContext() !== null;
    const name = nameProp ?? fieldContext?.name;

    const fieldBinding = useInputBinding(name);
    // Store-backed: the binding's ref registers the input, so the form can focus it.
    const bindingRef = fieldBinding && 'ref' in fieldBinding ? (fieldBinding.ref as React.Ref<TextInput>) : undefined;
    const inputRef = useMergedRef<TextInput>(ref, bindingRef);
    const labelledBy =
      fieldContext?.labelId && !inputProps.label && !inputProps.accessibilityLabel ? fieldContext.labelId : undefined;
    const mergedTextInputProps = useMemo<ExtendedTextInputProps | undefined>(
      () => labelledBy ? { 'aria-labelledby': labelledBy, ...textInputProps } : textInputProps,
      [labelledBy, textInputProps]
    );

    const shared = {
      disabled: disabled ?? fieldContext?.disabled,
      required: required ?? fieldContext?.required,
      textInputProps: mergedTextInputProps,
    };

    if (!fieldBinding) {
      return <Input ref={ref} name={name} {...inputProps} {...shared} />;
    }

    const { error: fieldError, ref: _bindingRef, ...binding } = fieldBinding as typeof fieldBinding & { ref?: unknown };

    return (
      <Input
        {...inputProps}
        {...shared}
        {...binding}
        ref={inputRef}
        error={inputProps.error ?? (framed ? undefined : fieldError)}
      />
    );
  },
  { displayName: 'FormInput' }
);
