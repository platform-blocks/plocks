import React, { useRef, useState } from 'react';
import { TextInput, View } from 'react-native';
import {
  DropdownSheet,
  Field,
  IconButton,
  Popover,
  Text,
  useControllableState,
  useI18n,
  useOverlayMode,
  useTheme,
  type FieldBaseProps,
} from '@plocks/ui';
import { Calendar } from '../Calendar/Calendar';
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
> {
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
}

export function MaskedDateInput({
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
  ...field
}: MaskedDateInputProps) {
  const theme = useTheme();
  const { locale: appLocale, t } = useI18n();
  const calendarLabel = t('plocks.choose_date');
  const { shouldUseModal } = useOverlayMode();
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

  const calendar = open && editable && (
    <Calendar
      value={committed}
      defaultDate={committed ?? undefined}
      locale={locale ?? appLocale}
      minDate={minDate}
      maxDate={maxDate}
      onChange={(date) => {
        if (!(date instanceof Date)) return;
        const next = fromDate(date);
        if (withTime) {
          next.hour = parts.hour || '00';
          next.minute = parts.minute || '00';
        }
        update(next);
        setOpen(false);
      }}
    />
  );
  const trigger = (
    <IconButton
      icon="calendar"
      accessibilityLabel={calendarLabel}
      variant="ghost"
      disabled={!editable}
      onPress={shouldUseModal ? () => setOpen(true) : undefined}
    />
  );
  return (
    <Field {...field} error={field.error || (invalid ? invalidMessage ?? t('plocks.valid_date') : undefined)}>
      {({ controlProps, invalid: fieldInvalid }) => (
        <View
          {...controlProps}
          role="group"
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            flexWrap: 'wrap',
            padding: 4,
            borderRadius: 6,
            borderWidth: 1,
            borderColor: fieldInvalid ? theme.colors.error[6] : theme.backgrounds.border,
          }}
        >
          {keys.map((key, i) => (
            <React.Fragment key={key}>
              {i > 0 && <Text>{key === 'hour' ? '  ' : key === 'minute' ? ':' : separator}</Text>}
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
                style={{
                  color: theme.text.primary,
                  width: key === 'year' ? 52 : 34,
                  minHeight: 36,
                  textAlign: 'center',
                }}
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
                  <DropdownSheet opened onClose={() => setOpen(false)} title={calendarLabel} withCloseButton>
                    {calendar}
                  </DropdownSheet>
                )}
              </>
            ) : (
              <Popover opened={open && editable} onChange={setOpen} disabled={!editable}>
                <Popover.Target>{trigger}</Popover.Target>
                <Popover.Dropdown>{calendar}</Popover.Dropdown>
              </Popover>
            ))}
        </View>
      )}
    </Field>
  );
}
