import React from 'react';
import { DropdownSheet, Popover, useControllableState, useI18n, useOverlayMode } from '@plocks/ui';
import type { PopoverProps } from '@plocks/ui';
import { EmojiPicker, type EmojiPickerProps } from '../EmojiPicker';

export interface EmojiPickerPopoverProps extends EmojiPickerProps {
  /** A pressable that forwards onPress and accessibility props. */
  children: React.ReactElement;
  opened?: boolean;
  defaultOpened?: boolean;
  onOpenChange?: (opened: boolean) => void;
  closeOnSelect?: boolean;
  title?: string;
  position?: PopoverProps['position'];
}

/** Anchored emoji chooser on desktop, presented in a sheet on smaller screens. */
export function EmojiPickerPopover({
  children,
  opened,
  defaultOpened,
  onOpenChange,
  onSelect,
  closeOnSelect = true,
  title,
  position = 'bottom-start',
  ...pickerProps
}: EmojiPickerPopoverProps) {
  const { t } = useI18n();
  const panelTitle = title ?? t('plocks.select_emoji');
  const { shouldUseModal } = useOverlayMode();
  const [open, setOpen] = useControllableState({
    value: opened,
    defaultValue: defaultOpened,
    finalValue: false,
    onChange: onOpenChange,
  });
  const picker = open && (
    <EmojiPicker
      withBorder={false}
      w={shouldUseModal ? '100%' : 352}
      h={400}
      {...pickerProps}
      onSelect={(selection) => {
        onSelect(selection);
        if (closeOnSelect) setOpen(false);
      }}
    />
  );
  if (shouldUseModal) {
    const target = children as React.ReactElement<{
      onPress?: (...args: unknown[]) => void;
      'aria-expanded'?: boolean;
      'aria-haspopup'?: 'dialog';
    }>;
    return (
      <>
        {React.cloneElement(target, {
          'aria-expanded': open,
          'aria-haspopup': 'dialog',
          onPress: (...args) => {
            target.props.onPress?.(...args);
            setOpen(!open);
          },
        })}
        {open && (
          <DropdownSheet opened onClose={() => setOpen(false)} title={panelTitle} withCloseButton>
            {picker}
          </DropdownSheet>
        )}
      </>
    );
  }
  return (
    <Popover opened={open} onChange={setOpen} position={position} offset={6}>
      <Popover.Target>{children}</Popover.Target>
      <Popover.Dropdown accessibilityLabel={panelTitle}>{picker}</Popover.Dropdown>
    </Popover>
  );
}
