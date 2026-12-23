import React, { useRef, useState } from 'react';
import { TextInput, View } from 'react-native';
import type { StyleProp, TextStyle, ViewStyle } from 'react-native';
import {
  DropdownSheet,
  Field,
  IconButton,
  Popover,
  Text,
  resolveDisabledOpacity,
  useControllableState,
  useI18n,
  useSlotStyles,
  useTheme,
  type FieldBaseProps,
  type StylesApiProps,
} from '@plocks/ui';
import { CalendarWithPresets } from '../Calendar/CalendarWithPresets';
import type { DatePreset } from '../Calendar/DatePresets';
import { useDropdownKind, type PickerDropdownProps } from '../DatePickerInput/dropdownType';
import { PickerActions } from '../DatePickerInput/PickerActions';
import {
  dateOrder,
  fromDate,
  parsePaste,
  toDate,
  width,
  type DateSegment,
  type Segment,
  type Segments,
} from './segments';

/**
 * Named parts of a MaskedDateInput, for the `styles` prop and
 * `theme.components.MaskedDateInput.styles`.
 *
 * - `root` — the outer wrapper (label, segments and messages)
 * - `label` — the label text
 * - `description` — the description text under the label
 * - `error` — the error message text
 * - `helperText` — the helper text
 * - `frame` — the bordered box around the segments and the calendar button
 * - `input` — one segment (day, month, year, hour, minute)
 * - `separator` — the text between two segments
 */
export type MaskedDateInputStylesNames =
  | 'root'
  | 'label'
  | 'description'
  | 'error'
  | 'helperText'
  | 'frame'
  | 'input'
  | 'separator';

export interface MaskedDateInputProps extends Pick<
  FieldBaseProps,
  | 'label'
  | 'description'
  | 'error'
  | 'required'
  | 'disabled'
  | 'readOnly'
  | 'style'
  | 'size'
  | 'testID'
  | 'accessibilityLabel'
  | 'helperText'
>, Omit<PickerDropdownProps, 'dropdownType'>, StylesApiProps<MaskedDateInputStylesNames, MaskedDateInputProps> {
  value?: Date | null;
  defaultValue?: Date | null;
  onChange?: (date: Date | null) => void;
  locale?: string;
  fieldOrder?: readonly [DateSegment, DateSegment, DateSegment];
  separator?: string;
  withTime?: boolean;
  withCalendar?: boolean;
  minDate?: Date;
  maxDate?: Date;
  invalidMessage?: string;
  /**
   * Quick-pick dates shown as buttons under the calendar: each has a `label`
   * and a `value` (a `Date`, a date string, or a function returning a `Date`).
   * Picking one fills the segments (with `withTime`, its time of day too) and
   * brings its month into view; the preset matching the value shows as pressed.
   */
  presets?: readonly DatePreset[];
  /** Close the calendar when a preset is picked. @default false */
  closeDropdownOnPresetSelect?: boolean;
  /**
   * How the calendar is presented: `'popover'` (default) anchors it to the
   * calendar button on desktop web and shows the centered card on native and
   * phone / tablet browsers; `'modal'` is always the centered card; `'sheet'`
   * a bottom sheet. Accepts a per-breakpoint object such as
   * `{ base: 'sheet', md: 'popover' }`.
   * @default 'popover'
   */
  dropdownType?: PickerDropdownProps['dropdownType'];
}

export function MaskedDateInput(props: MaskedDateInputProps) {
  const {
  value,
  defaultValue,
  onChange,
  locale,
  fieldOrder,
  separator = '/',
  withTime = false,
  withCalendar = true,
  minDate,
  maxDate,
  invalidMessage,
  presets,
  closeDropdownOnPresetSelect = false,
  dropdownType = 'popover',
  applyOnSubmit = false,
  applyLabel,
  cancelLabel,
  styles,
  ...field
  } = props;
  const theme = useTheme();
  const slots = useSlotStyles<MaskedDateInputStylesNames, MaskedDateInputProps>('MaskedDateInput', styles, props);
  // `theme.states.disabledOpacity`: the `Field` root fades, so the calendar button must not fade again.
  const rootFades = !!field.disabled && resolveDisabledOpacity(theme) !== undefined;
  const { locale: appLocale, t } = useI18n();
  const calendarLabel = t('plocks.choose_date');
  const kind = useDropdownKind(dropdownType, 'popover');
  const shouldUseModal = kind !== 'popover';
  // `applyOnSubmit`: the sheet / modal holds the pick until Apply.
  const drafting = applyOnSubmit && shouldUseModal;
  const [pick, setPick] = useState<{ date: Date; withOwnTime: boolean } | null>(null);
  const order = fieldOrder ?? dateOrder(locale ?? appLocale);
  const keys: readonly Segment[] = withTime ? [...order, 'hour', 'minute'] : order;
  const [committed, setCommitted] = useControllableState<Date | null>({
    value,
    defaultValue,
    finalValue: null,
    onChange,
  });
  const stamp = committed?.getTime() ?? null;
  const [draft, setDraft] = useState(() => ({ stamp, parts: fromDate(committed) }));
  const [open, setOpen] = useState(false);
  const inputs = useRef<Partial<Record<Segment, TextInput | null>>>({});
  const parts = draft.stamp === stamp ? draft.parts : fromDate(committed);
  if (draft.stamp !== stamp) setDraft({ stamp, parts });
  const editable = !field.disabled && !field.readOnly;
  const isAllowed = (date: Date) => !(minDate && date < minDate) && !(maxDate && date > maxDate);
  const parsed = toDate(parts, withTime);
  const invalid =
    keys.every((key) => !!parts[key]) && parts.year.length === 4 && (!parsed || !isAllowed(parsed));

  function update(next: Segments) {
    const parsedDate = toDate(next, withTime);
    const date = parsedDate && isAllowed(parsedDate) ? parsedDate : null;
    // Keep incomplete input while its committed value is null. An external value change resets every segment.
    setDraft({ stamp: date?.getTime() ?? null, parts: next });
    if ((date?.getTime() ?? null) !== stamp) setCommitted(date);
  }

  const closePanel = () => {
    setOpen(false);
    setPick(null);
  };
  /** Fills the segments from `date`; a calendar day keeps the typed time, a preset brings its own. */
  const commitDate = (date: Date, withOwnTime: boolean) => {
    const next = fromDate(date);
    if (withTime && !withOwnTime) {
      next.hour = parts.hour || '00';
      next.minute = parts.minute || '00';
    }
    update(next);
  };
  const shown = pick?.date ?? committed;
  const calendar = open && editable && (
    <CalendarWithPresets
      value={shown}
      defaultDate={committed ?? undefined}
      locale={locale ?? appLocale}
      minDate={minDate}
      maxDate={maxDate}
      onChange={(date) => {
        if (!(date instanceof Date)) return;
        if (drafting) {
          setPick({ date, withOwnTime: false });
          return;
        }
        commitDate(date, false);
        closePanel();
      }}
      presets={presets}
      presetValue={shown}
      onPresetSelect={(date) => {
        // Closing on a preset commits it, draft or not; otherwise a draft holds it.
        if (drafting && !closeDropdownOnPresetSelect) {
          setPick({ date, withOwnTime: true });
          return;
        }
        commitDate(date, true);
        if (closeDropdownOnPresetSelect) closePanel();
      }}
    />
  );
  const sheetBody =
    drafting || kind === 'sheet' || (presets && presets.length > 0) ? (
      <View style={{ padding: 16, paddingTop: 0 }}>
        <View style={{ alignItems: 'center' }}>{calendar}</View>
        {drafting ? (
          <PickerActions
            onCancel={closePanel}
            cancelLabel={cancelLabel}
            onDone={() => {
              if (pick) commitDate(pick.date, pick.withOwnTime);
              closePanel();
            }}
            doneLabel={applyLabel}
          />
        ) : null}
      </View>
    ) : (
      calendar
    );
  const trigger = (
    <IconButton
      icon="calendar"
      accessibilityLabel={calendarLabel}
      variant="ghost"
      disabled={!editable}
      style={rootFades ? BUTTON_UNFADED : undefined}
      onPress={shouldUseModal ? () => setOpen(true) : undefined}
    />
  );
  return (
    <Field {...field} styles={slots} error={field.error || (invalid ? invalidMessage ?? t('plocks.valid_date') : undefined)}>
      {({ controlProps, invalid: fieldInvalid }) => (
        <View
          {...controlProps}
          role="group"
          style={[
            {
              flexDirection: 'row',
              alignItems: 'center',
              flexWrap: 'wrap',
              padding: 4,
              borderRadius: 6,
              borderWidth: 1,
              borderColor: fieldInvalid ? theme.colors.error[6] : theme.backgrounds.border,
            },
            slots.frame as StyleProp<ViewStyle>,
          ]}
        >
          {keys.map((key, i) => (
            <React.Fragment key={key}>
              {i > 0 && <Text style={slots.separator as StyleProp<TextStyle>}>{key === 'hour' ? '  ' : key === 'minute' ? ':' : separator}</Text>}
              <TextInput
                ref={(node) => {
                  inputs.current[key] = node;
                }}
                accessibilityLabel={t('plocks.' + key)}
                aria-invalid={fieldInvalid}
                editable={editable}
                selectTextOnFocus
                keyboardType="number-pad"
                placeholder={
                  key === 'year' ? 'YYYY' : { month: 'MM', day: 'DD', hour: 'HH', minute: 'mm' }[key]
                }
                placeholderTextColor={theme.text.muted}
                value={parts[key]}
                style={[
                  {
                    color: theme.text.primary,
                    width: key === 'year' ? 52 : 34,
                    minHeight: 36,
                    textAlign: 'center',
                  },
                  slots.input as StyleProp<TextStyle>,
                ]}
                onChangeText={(text) => {
                  const pasted = parsePaste(text, order, parts);
                  if (pasted) {
                    update(pasted);
                    return;
                  }
                  const digits = text.replace(/\D/g, '').slice(0, width(key));
                  update({ ...parts, [key]: digits });
                  if (digits.length === width(key)) inputs.current[keys[i + 1]]?.focus();
                }}
                onKeyPress={(event) => {
                  if (event.nativeEvent.key === 'Backspace' && !parts[key] && i > 0)
                    inputs.current[keys[i - 1]]?.focus();
                }}
              />
            </React.Fragment>
          ))}
          {withCalendar &&
            (shouldUseModal ? (
              <>
                {trigger}
                {open && editable && (
                  <DropdownSheet
                    opened
                    onClose={closePanel}
                    title={calendarLabel}
                    withCloseButton
                    placement={kind === 'sheet' ? 'bottom' : 'center'}
                    scrollable={sheetBody !== calendar}
                    testID={field.testID ? `${field.testID}-sheet` : undefined}
                  >
                    {sheetBody}
                  </DropdownSheet>
                )}
              </>
            ) : (
              <Popover opened={open && editable} onChange={(next) => (next ? setOpen(true) : closePanel())} disabled={!editable}>
                <Popover.Target>{trigger}</Popover.Target>
                <Popover.Dropdown>{calendar}</Popover.Dropdown>
              </Popover>
            ))}
        </View>
      )}
    </Field>
  );
}

/** Cancels the disabled calendar button's own fade when the field root already carries it. */
const BUTTON_UNFADED: ViewStyle = { opacity: 1 };
