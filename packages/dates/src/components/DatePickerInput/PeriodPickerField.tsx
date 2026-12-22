import React, { useState } from 'react';
import { useControllableState, type FieldHandle } from '@plocks/ui';
import { PickerField, type PickerFieldBaseProps } from './PickerField';
import { collectDates } from '../Calendar/utils';
import type { CalendarValue } from '../Calendar/types';
import type { PeriodSelectionProps } from '../Calendar/periodSelection';

export interface PeriodFieldProps extends PickerFieldBaseProps, PeriodSelectionProps {
  locale?: string;
  formatValue?: (date: Date) => string;
  dropdownType?: 'modal' | 'popover';
  modalTitle?: string;
  closeOnSelect?: boolean;
  onOpen?: () => void;
  onClose?: () => void;
}
interface Props extends PeriodFieldProps {
  handleRef: React.Ref<FieldHandle>;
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
  ...field
}: Props) {
  const [selected, setSelected] = useControllableState<CalendarValue>({
    value,
    defaultValue,
    finalValue: null,
    onChange,
  });
  const [open, setOpen] = useState(false);
  const close = () => {
    setOpen(false);
    onClose?.();
  };
  const dates = collectDates(selected);
  return (
    <PickerField
      placeholder={title}
      {...field}
      handleRef={handleRef}
      panelTitle={modalTitle}
      opened={open}
      onOpenRequest={() => {
        setOpen(true);
        onOpen?.();
      }}
      onCloseRequest={close}
      hasValue={dates.length > 0}
      displayValue={dates.map(formatValue).join(type === 'range' ? ' – ' : ', ')}
      onClearValue={() => setSelected(type === 'single' ? null : type === 'multiple' ? [] : [null, null])}
    >
      {renderPicker(selected, (next) => {
        setSelected(next);
        if (closeOnSelect && (type !== 'range' || collectDates(next).length === 2)) close();
      })}
    </PickerField>
  );
}
