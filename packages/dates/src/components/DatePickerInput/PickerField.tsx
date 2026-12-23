import { useI18n } from '@plocks/ui';
import React, { useCallback, useImperativeHandle, useRef, useState } from 'react';
import { Keyboard, StyleSheet, View } from 'react-native';
import type { LayoutChangeEvent, StyleProp, ViewProps, ViewStyle } from 'react-native';

import {
  a11yProps,
  useA11yId,
  useFloating,
  hasDOM,
  isNative,
  isWeb,
  useKeyboardFocusOptional,
  useTheme,
  getControlSize,
  resolveDisabledOpacity,
  resolveSpacing,
  getLayoutStyles,
  useStyleProps,
  useDisclaimer,
  Chip,
  DropdownSheet,
  Field,
  Icon,
  Text,
  getDropdownSurfaceStyle,
  PickerTrigger,
} from '@plocks/ui';
import type {
  A11yProps,
  PlocksTheme,
  FieldHandle,
  FieldBaseProps,
  InputStylesNames,
  SlotStyle,
  SlotStyles,
  TextFieldBaseProps,
} from '@plocks/ui';
import { useDropdownKind, type PickerDropdownKind, type PickerDropdownType } from './dropdownType';

/**
 * Named parts of a picker input (the `styles` prop of DatePickerInput,
 * MonthPickerInput, YearPickerInput, WeekPickerInput, QuarterPickerInput,
 * DateTimePicker and the button form of TimePickerInput).
 *
 * - `root` — the outer wrapper (label, trigger and messages)
 * - `label` — the label text
 * - `description` — the description text under the label
 * - `error` — the error message text
 * - `helperText` — the helper (or success) message text
 * - `frame` — the bordered trigger box
 * - `input` — the formatted value / placeholder text
 * - `startSection` — wrapper around `startSection`
 * - `endSection` — wrapper around the trailing icon
 * - `pills` — the row of pills drawn over the value (`valueDisplay="pills"`)
 * - `pill` — one pill
 * - `dropdown` — the anchored popover surface (`dropdownType="popover"`)
 */
export type PickerFieldStylesNames = InputStylesNames | 'pills' | 'pill' | 'dropdown';

/** Field props every picker input (date / month / year / time) shares. */
export type PickerFieldBaseProps = FieldBaseProps &
  Pick<
    TextFieldBaseProps,
    | 'placeholder'
    | 'placeholderTextColor'
    | 'clearable'
    | 'clearButtonLabel'
    | 'onClear'
    | 'startSection'
    | 'endSection'
    | 'startSectionProps'
    | 'endSectionProps'
  >;

export interface PickerFieldProps extends PickerFieldBaseProps {
  /** Text in the box (the formatted value); empty shows the placeholder. */
  displayValue: string;
  /** Whether a value is set (shows the clear button when `clearable`). */
  hasValue: boolean;
  opened: boolean;
  onOpenRequest: () => void;
  onCloseRequest: () => void;
  /** Clears the value (the clear button and `ref.clear()`). */
  onClearValue: () => void;
  /**
   * `modal`: a centered card with a title (default). `sheet`: a bottom sheet.
   * `popover`: anchored to the field on desktop web, the centered card on
   * native and small screens. Accepts a per-breakpoint object.
   */
  dropdownType?: PickerDropdownType;
  /** Title of the sheet and accessible name of the popover. */
  panelTitle: string;
  /** Sheet width. */
  panelWidth?: number;
  /** Wrap the sheet's content in a ScrollView. @default true */
  panelScrollable?: boolean;
  /**
   * Values drawn as removable pills over the value text (`valueDisplay="pills"`).
   * `displayValue` stays the accessible value of the trigger.
   */
  pills?: readonly PickerPill[];
  /** Pills shown before the rest collapse into "+N". @default Infinity */
  maxDisplayedValues?: number;
  /** Icon shown at the end of the field (decorative). @default 'calendar' */
  icon?: string;
  /** The picker panel. */
  children: React.ReactNode;
  /** Ref of the field: focus / blur the trigger, clear the value. */
  handleRef?: React.Ref<FieldHandle>;
  /** Resolved part styles (the owning input's `useSlotStyles` result). */
  styles?: SlotStyles<PickerFieldStylesNames>;
}

/** One selected value of a `valueDisplay="pills"` field. */
export interface PickerPill {
  key: string;
  label: string;
  /** Removes the value; omit for a pill that cannot be removed. */
  onRemove?: () => void;
}

export interface UsePickerPanelOptions {
  opened: boolean;
  onClose: () => void;
  dropdownType?: PickerDropdownType;
  /** Presentation when `dropdownType` is not given. @default 'modal' */
  fallback?: PickerDropdownKind;
  /** Title of the sheet and accessible name of the popover. */
  title: string;
  /** Width of the centered card; caps the content of a bottom sheet. */
  panelWidth?: number;
  /** Wrap the sheet's content in a ScrollView. @default true */
  scrollable?: boolean;
  /** Pad the panel content (the popover on all sides, the sheet below its header). @default true */
  padded?: boolean;
  /** `styles.dropdown` of the owning input: applied to the popover surface, after its own style. */
  popoverStyle?: SlotStyle;
  testID?: string;
}

export interface PickerPanel {
  /** The presentation in effect. */
  kind: PickerDropdownKind;
  /** Whether the panel is an anchored popover (else a sheet / modal). */
  isPopover: boolean;
  /** `id` of the popover element (for `aria-controls`). */
  panelId: string;
  /** Ref callback for the element the popover is anchored to. */
  setReference: (node: View | null) => void;
  /** The popover — render it next to the anchor. `null` unless `isPopover`. */
  renderPopover: (children: React.ReactNode) => React.ReactNode;
  /** The sheet / modal. `null` when `isPopover`. */
  renderSheet: (children: React.ReactNode) => React.ReactNode;
}

/**
 * Internal: presents a picker panel as `dropdownType` asks — an anchored
 * `useFloating` dialog (popover), the shared `DropdownSheet` as a centered
 * card (modal) or pinned to the bottom edge (sheet).
 */
export function usePickerPanel({
  opened,
  onClose,
  dropdownType,
  fallback = 'modal',
  title,
  panelWidth,
  scrollable = true,
  padded = true,
  popoverStyle,
  testID,
}: UsePickerPanelOptions): PickerPanel {
  const theme = useTheme();
  const kind = useDropdownKind(dropdownType, fallback);
  const isPopover = kind === 'popover';
  const baseId = useA11yId(undefined, 'plocks-picker-panel');
  const panelId = `${baseId}-panel`;

  const floating = useFloating({
    opened: opened && isPopover,
    onDismiss: onClose,
    placement: 'bottom-start',
    offset: 6,
    boundary: 8,
    role: 'dialog',
    id: panelId,
    layer: 'popover',
    // Keyboard users land in the panel (first control); Escape returns them.
    autoFocus: true,
    initialFocus: 'first-tabbable',
  });
  const { refs } = floating;
  const setReference = useCallback((node: View | null) => refs.setReference(node), [refs]);

  const panelPadding = padded ? getPanelPadding(theme) : 0;

  const renderPopover = (children: React.ReactNode): React.ReactNode => {
    if (!isPopover) return null;
    const floatingProps = floating.getFloatingProps({
      'aria-label': title,
      style: [getDropdownSurfaceStyle(theme), { padding: panelPadding }, popoverStyle],
      testID: testID ? `${testID}-popover` : undefined,
    }) as ViewProps;
    return floating.renderFloating(<View {...floatingProps}>{children}</View>);
  };

  const renderSheet = (children: React.ReactNode): React.ReactNode => {
    if (isPopover) return null;
    const bottom = kind === 'sheet';
    return (
      <DropdownSheet
        opened={opened}
        onClose={onClose}
        title={title}
        withCloseButton
        scrollable={scrollable}
        placement={bottom ? 'bottom' : 'center'}
        maxWidth={bottom ? undefined : panelWidth}
        testID={testID ? `${testID}-sheet` : undefined}
      >
        <View
          style={[
            { padding: panelPadding, paddingTop: 0 },
            // A bottom sheet spans the screen; keep the panel at its own width.
            bottom ? { width: '100%', maxWidth: panelWidth, alignSelf: 'center' } : null,
          ]}
        >
          {children}
        </View>
      </DropdownSheet>
    );
  };

  return { kind, isPopover, panelId, setReference, renderPopover, renderSheet };
}

/**
 * Internal: the shared shell of the picker inputs — the `Field` frame, a
 * button trigger showing the formatted value (`aria-haspopup="dialog"`,
 * `aria-expanded`; native announces label then value), a separate labelled
 * clear button, and the panel in the shared `DropdownSheet` (modal) or an
 * anchored `useFloating` dialog (popover, desktop web).
 */
export function PickerField(props: PickerFieldProps) {
  const { t: translateBuiltin } = useI18n();
  const {
    displayValue,
    hasValue,
    opened,
    onOpenRequest,
    onCloseRequest,
    onClearValue,
    dropdownType = 'modal',
    panelTitle,
    panelWidth,
    panelScrollable = true,
    pills,
    maxDisplayedValues = Infinity,
    icon = 'calendar',
    children,
    handleRef,
    label,
    description,
    error,
    helperText,
    success,
    required = false,
    withAsterisk,
    disabled = false,
    readOnly = false,
    size = 'md',
    radius,
    variant = 'default',
    accessibilityLabel,
    accessibilityHint,
    labelProps,
    descriptionProps,
    placeholder,
    placeholderTextColor,
    clearable = false,
    clearButtonLabel = translateBuiltin('plocks.clear'),
    onClear,
    startSection,
    endSection,
    startSectionProps,
    endSectionProps,
    onFocus,
    onBlur,
    fullWidth,
    disclaimer,
    disclaimerProps,
    style,
    styles: slots,
    testID,
  } = props;

  const theme = useTheme();
  const keyboardFocus = useKeyboardFocusOptional();
  const spacingStyles = useStyleProps(props);
  const renderDisclaimer = useDisclaimer(disclaimer, disclaimerProps);
  const baseId = useA11yId(undefined, 'plocks-picker');
  const triggerRef = useRef<View | null>(null);
  const metrics = getControlSize(theme, size);

  const panel = usePickerPanel({
    opened,
    onClose: onCloseRequest,
    dropdownType,
    title: panelTitle,
    panelWidth,
    scrollable: panelScrollable,
    popoverStyle: slots?.dropdown,
    testID,
  });
  // `theme.states.disabledOpacity`: the `Field` root fades, so nothing inside grays out or fades again.
  const keepsColors = resolveDisabledOpacity(theme) !== undefined;
  const useSheet = !panel.isPopover;
  const panelId = panel.panelId;
  const setReference = panel.setReference;

  const setTriggerNode = useCallback(
    (node: View | null) => {
      triggerRef.current = node;
      setReference(node);
    },
    [setReference]
  );

  const open = useCallback(() => {
    if (disabled || readOnly) return;
    // Another field's keyboard would cover the panel.
    if (keyboardFocus) keyboardFocus.dismissKeyboard();
    else if (isNative) Keyboard.dismiss();
    onOpenRequest();
  }, [disabled, readOnly, keyboardFocus, onOpenRequest]);

  const handlePress = useCallback(() => {
    if (opened) onCloseRequest();
    else open();
  }, [opened, onCloseRequest, open]);

  const handleClear = useCallback(() => {
    if (disabled || readOnly) return;
    onClearValue();
    onClear?.();
    // The clear button unmounts; keep keyboard focus on the field.
    if (isWeb) requestAnimationFrame(() => triggerRef.current?.focus?.());
  }, [disabled, readOnly, onClearValue, onClear]);

  useImperativeHandle(
    handleRef,
    (): FieldHandle => ({
      focus: () => triggerRef.current?.focus?.(),
      blur: () => triggerRef.current?.blur?.(),
      clear: handleClear,
      isFocused: () => hasDOM && document.activeElement === (triggerRef.current as unknown),
    }),
    [handleClear]
  );

  const buildTriggerA11y = (controlProps: A11yProps) => {
    const nameFallback = !label && !accessibilityLabel ? placeholder : undefined;
    return {
      ...controlProps,
      ...(nameFallback && !controlProps['aria-label'] ? { 'aria-label': nameFallback } : null),
      ...a11yProps({
        role: 'button',
        expanded: opened,
        hasPopup: 'dialog',
        controls: opened && !useSheet ? panelId : undefined,
        disabled,
        // Native reads the value after the label ("Birthday, March 3, 2026, button");
        // on web it is the button's text.
        value: !isWeb && displayValue ? { text: displayValue } : undefined,
      }),
      'aria-expanded': opened,
    };
  };

  // Pills are drawn over the value slot as siblings of the trigger (a button
  // may not hold other buttons). The trigger keeps the full value as invisible
  // text, so its text content / accessible value is unchanged.
  const showPills = !!pills && pills.length > 0;
  const showClear = clearable && hasValue && !disabled && !readOnly;
  const [startWidth, setStartWidth] = useState(0);
  const measureStart = useCallback((event: LayoutChangeEvent) => setStartWidth(event.nativeEvent.layout.width), []);
  const hasEndSection = endSection !== null && endSection !== false;
  const framePadding = variant === 'unstyled' ? 0 : metrics.paddingX;
  const pillsStyle: ViewStyle = {
    start: framePadding + (startSection ? startWidth + metrics.gap : 0),
    end: framePadding + (hasEndSection ? metrics.iconSize + metrics.gap : 0) + (showClear ? 24 + metrics.gap : 0),
  };
  const shownPills = showPills ? pills.slice(0, Math.max(0, maxDisplayedValues)) : [];
  const hiddenCount = showPills ? pills.length - shownPills.length : 0;

  // `fullWidth` first, so an explicit `w` (in `spacingStyles`) wins.
  const rootStyle: StyleProp<ViewStyle> = [getLayoutStyles({ fullWidth }), spacingStyles, style];

  return (
    <Field
      id={baseId}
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
      labelProps={labelProps}
      descriptionProps={descriptionProps}
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      styles={slots}
      style={rootStyle}
      testID={testID}
    >
      {({ controlProps, invalid, success: successState }) => (
        <>
          <View style={ANCHOR_WRAPPER}>
            <PickerTrigger
              triggerRef={setTriggerNode}
              triggerProps={{ ...buildTriggerA11y(controlProps), onFocus, onBlur }}
              onPress={handlePress}
              displayValue={showPills ? '' : displayValue}
              placeholder={showPills ? displayValue : placeholder}
              placeholderTextColor={showPills ? 'transparent' : placeholderTextColor}
              size={size}
              radius={radius}
              variant={variant}
              opened={opened}
              invalid={invalid}
              success={successState}
              disabled={disabled}
              readOnly={readOnly}
              startSection={
                startSection && showPills ? <View onLayout={measureStart}>{startSection}</View> : startSection
              }
              startSectionProps={startSectionProps}
              endSection={
                endSection ?? (
                  <Icon name={icon} size={metrics.iconSize} color={disabled && !keepsColors ? theme.text.disabled : theme.text.muted} decorative />
                )
              }
              endSectionProps={endSectionProps}
              showClear={showClear}
              onClear={handleClear}
              clearButtonLabel={clearButtonLabel}
              styles={slots}
              testID={testID ? `${testID}-trigger` : undefined}
            />
            {showPills ? (
              <View
                style={[PILLS, POINTER.boxNone, pillsStyle, slots?.pills as StyleProp<ViewStyle>]}
                testID={testID ? `${testID}-pills` : undefined}
              >
                {shownPills.map((pill) => (
                  <Chip
                    key={pill.key}
                    size={size}
                    variant="surface"
                    disabled={disabled}
                    style={
                      slots?.pill || (disabled && keepsColors)
                        ? [disabled && keepsColors ? PILL_UNFADED : null, slots?.pill as StyleProp<ViewStyle>]
                        : undefined
                    }
                    onRemove={disabled || readOnly ? undefined : pill.onRemove}
                    removeButtonLabel={translateBuiltin('plocks.remove_item', { name: pill.label })}
                  >
                    {pill.label}
                  </Chip>
                ))}
                {hiddenCount > 0 ? (
                  <Text size="sm" c="secondary" testID={testID ? `${testID}-pills-more` : undefined}>
                    +{hiddenCount}
                  </Text>
                ) : null}
              </View>
            ) : null}
            {panel.renderPopover(children)}
          </View>
          {renderDisclaimer()}
          {panel.renderSheet(children)}
        </>
      )}
    </Field>
  );
}

const ANCHOR_WRAPPER: ViewStyle = { position: 'relative', width: '100%' };
// Compiled, not inline: react-native-web only honours `box-none` from StyleSheet.create.
const POINTER = StyleSheet.create({ boxNone: { pointerEvents: 'box-none' } });
/** One row over the trigger's value slot; what does not fit is clipped. */
const PILLS: ViewStyle = {
  position: 'absolute',
  top: 0,
  bottom: 0,
  flexDirection: 'row',
  alignItems: 'center',
  gap: 4,
  overflow: 'hidden',
};

/** Cancels a disabled chip's own fade when the field root already carries it. */
const PILL_UNFADED: ViewStyle = { opacity: 1 };

/** DropdownSheet's card border (centered placement). */
const SHEET_BORDER = 1;

const getPanelPadding = (theme: PlocksTheme): number => resolveSpacing(theme, 'md') as number;

/**
 * `panelWidth` that fits a panel of `contentWidth` exactly — the panel padding
 * and card border on both sides — so a fixed-width panel (a calendar) isn't
 * left floating in a wider sheet on phones.
 */
export const getSheetWidthFor = (theme: PlocksTheme, contentWidth: number): number =>
  contentWidth + 2 * (getPanelPadding(theme) + SHEET_BORDER);
