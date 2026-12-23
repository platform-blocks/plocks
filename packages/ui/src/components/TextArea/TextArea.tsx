import { useI18n } from '../../core/i18n/I18nContext';
import React, { useCallback, useMemo, useRef, useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { ClearButton } from '../../core/components/ClearButton';
import { factory } from '../../core/factory/factory';
import { webProps } from '../../core/platform/webProps';
import { webStyle } from '../../core/platform/webStyle';
import { useSlotStyles } from '../../core/theme/slotStyles';
import { useTheme } from '../../core/theme/ThemeProvider';
import { getLayoutStyles, extractLayoutProps } from '../../core/utils/layout';
import { useMergedRef } from '../../core/utils/mergeRefs';
import { mergeSlotProps } from '../../core/utils/mergeSlotProps';
import { resolveStyleProps, extractStyleProps } from '../../core/utils/spacing';
import { useControllableState } from '../../hooks/useControllableState/useControllableState';
import { useDisclaimer, extractDisclaimerProps } from '../_internal/Disclaimer/disclaimerUtils';
import { Field, FieldBoundary } from '../_internal/Field/Field';
import { getFieldFrameStyles } from '../_internal/Field/fieldFrameStyles';
import { getTextAreaStyles } from './styles';
import type { TextInputFocusEvent } from '../Input/types';
import type { TextAreaProps, TextAreaStylesNames } from './types';

const PLOCKS_INPUT_DATASET = { plocksInput: 'true' } as const;

/**
 * Multi-line text field. Label, description, error and helper text come from
 * the shared `Field` frame (linked to the text area for assistive technology,
 * errors announced); the box matches Input, including the focus ring
 * (`variant="unstyled"` draws neither). `h` fixes the box height; `flex`
 * makes the field fill its parent's height instead. `ref` points at the TextInput.
 */
export const TextArea = factory<{
  props: TextAreaProps;
  ref: TextInput;
}>(
  (props, ref) => {
  const { t: translateBuiltin } = useI18n();
    // `h` sizes the text box, not the root, so it is taken off before the style props.
    const { h, ...propsWithoutH } = props;
    const { styleProps, otherProps: propsAfterSpacing } = extractStyleProps(propsWithoutH);
    const { layoutProps, otherProps: propsAfterLayout } = extractLayoutProps(propsAfterSpacing);
    const { disclaimerProps: disclaimerData, otherProps } = extractDisclaimerProps(propsAfterLayout);

    const {
      id,
      flex,
      focused: focusedProp,
      value,
      defaultValue,
      onChangeText,
      label,
      description,
      error,
      helperText,
      success,
      disabled = false,
      readOnly = false,
      required = false,
      withAsterisk,
      placeholder,
      placeholderTextColor,
      size = 'md',
      variant = 'default',
      // Undefined by design — the `input` radius token supplies the default.
      radius,
      rows = 3,
      minRows = 1,
      maxRows,
      autoResize = false,
      maxLength,
      showCharCounter = false,
      resize = 'none',
      textInputProps,
      style,
      testID,
      clearable,
      clearButtonLabel,
      onClear,
      labelProps,
      descriptionProps,
      accessibilityLabel,
      accessibilityHint,
      startSection,
      endSection,
      startSectionProps,
      endSectionProps,
      bottomSection,
      bottomSectionPointerEvents = 'auto',
      onFocus,
      onBlur,
      editable: editableProp,
      scrollEnabled,
      styles: stylesProp,
      // Form integration / keyboard hand-off ids: nothing to wire on a text area.
      name: _name,
      keyboardFocusId: _keyboardFocusId,
      ...nativeProps
    } = otherProps;

    const theme = useTheme();
    const slots = useSlotStyles<TextAreaStylesNames, TextAreaProps>('TextArea', stylesProp, props);
    // The root part is applied here (it must sit under the layout props), not by `Field`.
    const fieldSlots = useMemo(() => (slots.root ? { ...slots, root: undefined } : slots), [slots]);
    const renderDisclaimer = useDisclaimer(disclaimerData.disclaimer, disclaimerData.disclaimerProps);
    const [focused, setFocused] = useState(false);
    const textInputRef = useRef<TextInput>(null);
    const mergedRef = useMergedRef<TextInput>(textInputRef, ref);

    const { rowHeight, styles } = getTextAreaStyles(theme, size);

    const [currentValue, setCurrentValue] = useControllableState<string>({
      value,
      defaultValue,
      finalValue: '',
      onChange: onChangeText,
    });

    // Rows follow the content while auto-resizing; derived during render.
    const lineCount = currentValue ? currentValue.split('\n').length : rows;
    const visibleRows = autoResize
      ? Math.max(minRows, maxRows ? Math.min(lineCount, maxRows) : lineCount)
      : rows;

    const {
      style: textInputStyle,
      onFocus: textInputOnFocus,
      onBlur: textInputOnBlur,
      ...restTextInputProps
    } = textInputProps ?? {};

    // `textInputProps.onFocus` / `onBlur` get the native event and run alongside
    // the field's own focus tracking, never instead of it.
    const handleFocus = useCallback(
      (event: TextInputFocusEvent) => {
        setFocused(true);
        textInputOnFocus?.(event);
        onFocus?.();
      },
      [textInputOnFocus, onFocus]
    );

    const handleBlur = useCallback(
      (event: TextInputFocusEvent) => {
        setFocused(false);
        textInputOnBlur?.(event);
        onBlur?.();
      },
      [textInputOnBlur, onBlur]
    );

    const handleChangeText = useCallback(
      (text: string) => {
        if (maxLength && text.length > maxLength) return;
        setCurrentValue(text);
      },
      [maxLength, setCurrentValue]
    );

    const showClearButton = !!clearable && !disabled && !readOnly && currentValue.length > 0;

    const handleClear = useCallback(() => {
      if (disabled) return;
      setCurrentValue('');
      textInputRef.current?.clear?.();
      requestAnimationFrame(() => textInputRef.current?.focus?.());
      onClear?.();
    }, [disabled, setCurrentValue, onClear]);

    // A press on the bottom section that no control inside it claimed lands here.
    const focusFromBottomSection = useCallback(() => {
      if (disabled) return;
      textInputRef.current?.focus?.();
    }, [disabled]);
    const claimBottomSectionPress = useCallback(() => !disabled, [disabled]);

    const charCount = currentValue.length;
    const isCharCountError = maxLength ? charCount > maxLength : false;
    const fill = flex !== undefined;
    // Filling, the box takes the space its parent leaves (an explicit `h` still wins).
    const inputHeight = typeof h === 'number' ? h : fill ? undefined : visibleRows * rowHeight;
    const isFocused = (focusedProp ?? focused) && !disabled;

    const editable = !disabled && !readOnly && editableProp !== false;
    const hasBottomSection = bottomSection !== undefined && bottomSection !== null && bottomSection !== false;

    return (
      <Field
        id={id}
        label={label}
        description={description}
        error={error}
        helperText={helperText}
        success={success}
        required={required}
        withAsterisk={withAsterisk}
        disabled={disabled}
        readOnly={readOnly}
        size={size}
        accessibilityLabel={accessibilityLabel}
        accessibilityHint={accessibilityHint}
        labelFor
        labelProps={labelProps}
        descriptionProps={descriptionProps}
        testID={testID}
        styles={fieldSlots}
        // `fullWidth` first, so an explicit `w` wins.
        style={[
          styles.root,
          fill ? { flex, minHeight: 0 } : null,
          slots.root,
          getLayoutStyles(layoutProps),
          resolveStyleProps(styleProps, theme),
          style,
        ]}
      >
        {({ controlProps, invalid, success: successState }) => {
          const frame = getFieldFrameStyles(theme, size, variant, radius, invalid, isFocused, disabled, successState);
          return (
            <>
              <View style={[frame.frame, styles.frame, fill ? styles.frameFill : null, slots.frame]}>
                {isFocused && variant !== 'unstyled' ? <View style={frame.focusRing} /> : null}
                {startSection ? (
                  <FieldBoundary>
                    <View {...mergeSlotProps(
                        { style: slots.startSection ? [frame.startSection, slots.startSection] : frame.startSection },
                        startSectionProps
                      )}>{startSection}</View>
                  </FieldBoundary>
                ) : null}

                <View style={frame.control}>
                  <TextInput
                    ref={mergedRef}
                    {...controlProps}
                    value={currentValue}
                    onChangeText={handleChangeText}
                    onFocus={handleFocus}
                    onBlur={handleBlur}
                    placeholder={placeholder}
                    placeholderTextColor={placeholderTextColor ?? theme.text.muted}
                    multiline
                    numberOfLines={visibleRows}
                    maxLength={maxLength}
                    textAlignVertical="top"
                    scrollEnabled={scrollEnabled ?? !autoResize}
                    {...nativeProps}
                    {...restTextInputProps}
                    {...webProps({ dataSet: PLOCKS_INPUT_DATASET })}
                    editable={editable}
                    style={[
                      frame.input,
                      styles.input,
                      fill ? styles.inputFill : null,
                      { height: inputHeight, paddingEnd: showClearButton ? 32 : 0 },
                      webStyle({ resize }),
                      slots.input,
                      textInputStyle,
                    ]}
                  />
                  {hasBottomSection ? (
                    <FieldBoundary>
                      <View
                        style={[styles.bottomSection, disabled ? styles.bottomSectionDisabled : null, slots.bottomSection]}
                        onStartShouldSetResponder={claimBottomSectionPress}
                        onResponderRelease={focusFromBottomSection}
                        testID={testID ? `${testID}-bottom-section` : undefined}
                      >
                        <View style={{ pointerEvents: bottomSectionPointerEvents }}>{bottomSection}</View>
                      </View>
                    </FieldBoundary>
                  ) : null}
                </View>

                {endSection ? (
                  <FieldBoundary>
                    <View {...mergeSlotProps(
                        { style: slots.endSection ? [frame.endSection, slots.endSection] : frame.endSection },
                        endSectionProps
                      )}>{endSection}</View>
                  </FieldBoundary>
                ) : null}

                {showClearButton ? (
                  <ClearButton
                    onPress={handleClear}
                    size={size}
                    accessibilityLabel={clearButtonLabel ?? translateBuiltin('plocks.clear')}
                    style={styles.clearButton}
                  />
                ) : null}
              </View>

              {showCharCounter && maxLength ? (
                <Text style={[styles.counter, isCharCountError && styles.counterError, slots.counter]}>
                  {charCount}/{maxLength}
                </Text>
              ) : null}

              {renderDisclaimer()}
            </>
          );
        }}
      </Field>
    );
  },
  { displayName: 'TextArea' }
);
