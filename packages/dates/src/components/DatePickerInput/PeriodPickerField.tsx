import React, { useState } from 'react';
import { useControllableState, type FieldHandle, type SlotStyles } from '@plocks/ui';
import { useDropdownKind, type PickerDropdownProps } from './dropdownType';
import { PickerActions } from './PickerActions';
import { PickerField, type PickerFieldBaseProps, type PickerFieldStylesNames } from './PickerField';
import { usePickerDraft } from './usePickerDraft';
import { collectDates } from '../Calendar/utils';
import type { CalendarValue } from '../Calendar/types';
import type { PeriodSelectionProps } from '../Calendar/periodSelection';

export interface PeriodFieldProps extends PickerFieldBaseProps, PeriodSelectionProps, PickerDropdownProps {
  locale?: string;
  formatValue?: (date: Date) => string;
  /**
   * How selected periods show in the field when `type="multiple"`: `'text'`
   * joins them with commas; `'pills'` draws each as a removable pill.
   * @default 'text'
   */
  valueDisplay?: 'text' | 'pills';
  /** With `valueDisplay="pills"`: pills shown before the rest collapse into "+N". @default Infinity */
  maxDisplayedValues?: number;
  modalTitle?: string;
  closeOnSelect?: boolean;
  onOpen?: () => void;
  onClose?: () => void;
}
interface Props extends PeriodFieldProps {
  handleRef: React.Ref<FieldHandle>;
  /** Resolved part styles (the owning input's `useSlotStyles` result). */
  styles?: SlotStyles<PickerFieldStylesNames>;
  title: string;
  formatValue: (date: Date) => string;
  renderPicker: (value: CalendarValue, select: (next: CalendarValue) => void) => React.ReactNode;
}
export function PeriodPickerField({
  handleRef,
  title,
  formatValue,
  renderPicker,
  type = 'single',
  value,
  defaultValue,
  onChange,
  closeOnSelect = type !== 'multiple',
  onOpen,
  onClose,
  modalTitle = title,
  dropdownType = 'modal',
  applyOnSubmit = false,
  applyLabel,
  cancelLabel,
  valueDisplay = 'text',
  maxDisplayedValues,
  ...field
}: Props) {
  const [selected, setSelected] = useControllableState<CalendarValue>({
    value,
    defaultValue,
    finalValue: null,
    onChange,
  });
  const [open, setOpen] = useState(false);
  const kind = useDropdownKind(dropdownType);
  const draft = usePickerDraft<CalendarValue>({
    value: selected,
    onCommit: setSelected,
    enabled: applyOnSubmit && kind !== 'popover',
    opened: open,
  });
  const close = () => {
    setOpen(false);
    onClose?.();
  };
  const dates = collectDates(selected);
  const pills =
    valueDisplay === 'pills' && type === 'multiple'
      ? dates.map((date) => ({
          key: String(date.getTime()),
          label: formatValue(date),
          onRemove: () => setSelected(dates.filter((item) => item !== date)),
        }))
      : undefined;
  return (
    <PickerField
      placeholder={title}
      {...field}
      handleRef={handleRef}
      panelTitle={modalTitle}
      dropdownType={dropdownType}
      opened={open}
      onOpenRequest={() => {
        setOpen(true);
        onOpen?.();
      }}
      onCloseRequest={close}
      hasValue={dates.length > 0}
      displayValue={dates.map(formatValue).join(type === 'range' ? ' – ' : ', ')}
      pills={pills}
      maxDisplayedValues={maxDisplayedValues}
      onClearValue={() => setSelected(type === 'single' ? null : type === 'multiple' ? [] : [null, null])}
    >
      {renderPicker(draft.value, (next) => {
        draft.setValue(next);
        // A draft waits for Apply.
        if (draft.drafting) return;
        if (closeOnSelect && (type !== 'range' || collectDates(next).length === 2)) close();
      })}
      {draft.drafting ? (
        <PickerActions
          onCancel={close}
          cancelLabel={cancelLabel}
          onDone={() => {
            draft.apply();
            close();
          }}
          doneLabel={applyLabel}
        />
      ) : null}
    </PickerField>
  );
}
