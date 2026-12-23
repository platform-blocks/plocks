import React, { useState } from 'react';
import {
  AutoComplete,
  Button,
  Dialog,
  Menu,
  Popover,
  Select,
  Slider,
  Text,
  useDialog,
  useDirection,
  useI18n,
  useReducedMotion,
  useTheme,
  useToast,
} from '@plocks/ui';

export const sports = [
  { label: 'Soccer', value: 'soccer' },
  { label: 'Basketball', value: 'basketball', disabled: true },
  { label: 'Tennis', value: 'tennis' },
];

export const cities = [
  { label: 'Paris', value: 'paris' },
  { label: 'Prague', value: 'prague' },
  { label: 'Oslo', value: 'oslo' },
];

/** Prints the conditions it renders under. */
export function Probe() {
  const { isRTL } = useDirection();
  const theme = useTheme();
  const reducedMotion = useReducedMotion();
  const { t, locale } = useI18n();
  return (
    <Text testID="probe">
      {[isRTL ? 'rtl' : 'ltr', theme.colorScheme, reducedMotion ? 'still' : 'moving', locale, t('plocks.close')].join(' | ')}
    </Text>
  );
}

export function PrimaryProbe() {
  const theme = useTheme();
  return <Text testID="primary">{theme.colors.primary[5]}</Text>;
}

export function ConfirmDialog({ onClose }: { onClose?: () => void }) {
  const [opened, setOpened] = useState(false);
  return (
    <>
      <Button title="Delete" onPress={() => setOpened(true)} />
      <Dialog
        opened={opened}
        title="Delete project?"
        onClose={() => {
          onClose?.();
          setOpened(false);
        }}
      >
        <Text>This cannot be undone.</Text>
        <Button title="Confirm" onPress={() => setOpened(false)} />
      </Dialog>
    </>
  );
}

export function HookDialog() {
  const { openDialog } = useDialog();
  return <Button title="Ask" onPress={() => openDialog({ variant: 'modal', title: 'From a hook', content: <Text>Hook body</Text> })} />;
}

export function SportSelect({ onChange }: { onChange?: (value: unknown) => void }) {
  return <Select label="Sport" options={sports} onChange={(value) => onChange?.(value)} />;
}

export function CityAutoComplete({ onSelect }: { onSelect?: (value: unknown) => void }) {
  return <AutoComplete label="City" data={cities} onSelect={(item) => onSelect?.(item.value)} />;
}

export function ActionsMenu({ onRename, onClose }: { onRename?: () => void; onClose?: () => void }) {
  return (
    <Menu onClose={onClose}>
      <Button title="Actions" />
      <Menu.Dropdown>
        <Menu.Item onPress={onRename}>Rename</Menu.Item>
        <Menu.Item disabled>Archive</Menu.Item>
        <Menu.Item>Delete</Menu.Item>
      </Menu.Dropdown>
    </Menu>
  );
}

export function FiltersPopover() {
  return (
    <Popover>
      <Popover.Target>
        <Button title="Filters" />
      </Popover.Target>
      <Popover.Dropdown>
        <Text>Filter options</Text>
      </Popover.Dropdown>
    </Popover>
  );
}

export function SaveToast({ autoHide = 2000 }: { autoHide?: number }) {
  const toast = useToast();
  return <Button title="Save" onPress={() => toast.show({ message: 'Saved', autoHide })} />;
}

export function VolumeSlider(props: Partial<React.ComponentProps<typeof Slider>>) {
  return <Slider label="Volume" defaultValue={20} min={0} max={100} {...props} />;
}
