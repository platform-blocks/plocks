import React from 'react';

import {
  findDialog,
  findToast,
  fireEvent,
  getDialog,
  getMenu,
  getPopover,
  getToast,
  openMenu,
  openSelect,
  pressAndroidBack,
  pressBackdrop,
  queryAllToasts,
  queryDialog,
  queryMenu,
  queryPopover,
  queryToast,
  renderWithPlocks,
  screen,
  setDefaultRect,
  settle,
  within,
} from '@plocks/test-utils/native';
import { ActionsMenu, ConfirmDialog, FiltersPopover, HookDialog, SaveToast, SportSelect } from '../__fixtures__/components';

const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));

describe('dialogs (native)', () => {
  it('finds an open dialog by title and scopes queries to it', async () => {
    renderWithPlocks(<ConfirmDialog />);
    expect(queryDialog()).toBeNull();
    expect(() => getDialog()).toThrow('Unable to find an open dialog');

    press('Delete');
    const dialog = await findDialog('Delete project?');
    expect(getDialog(/delete/i)).toBe(dialog);
    expect(queryDialog('Something else')).toBeNull();
    expect(within(dialog).getByText('This cannot be undone.')).toBeTruthy();

    fireEvent.press(within(dialog).getByRole('button', { name: 'Confirm' }));
    await settle();
    expect(queryDialog()).toBeNull();
  });

  it('finds a dialog opened with useDialog()', async () => {
    renderWithPlocks(<HookDialog />);
    press('Ask');
    expect(within(await findDialog('From a hook')).getByText('Hook body')).toBeTruthy();
  });

  it('closes on a backdrop press', async () => {
    const onClose = jest.fn();
    renderWithPlocks(<ConfirmDialog onClose={onClose} />);
    press('Delete');
    await findDialog();
    await pressBackdrop();
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(queryDialog()).toBeNull();
  });

  it('closes on Android back', async () => {
    const onClose = jest.fn();
    renderWithPlocks(<ConfirmDialog onClose={onClose} />);
    press('Delete');
    await findDialog();
    await pressAndroidBack();
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(queryDialog()).toBeNull();
  });

  it('treats the sheet a Select opens as a dialog, dismissed by its backdrop', async () => {
    renderWithPlocks(<SportSelect />);
    await openSelect('Sport');
    expect(within(getDialog()).getAllByRole('option')).toHaveLength(3);
    await pressBackdrop();
    expect(queryDialog()).toBeNull();
  });

  it('throws when there is no overlay to dismiss', async () => {
    renderWithPlocks(<ConfirmDialog />);
    await expect(pressBackdrop()).rejects.toThrow('no open overlay');
  });
});

describe('popover and menu (native)', () => {
  it('opens a popover, because host views are measurable', async () => {
    renderWithPlocks(<FiltersPopover />);
    expect(queryPopover()).toBeNull();
    press('Filters');
    await settle();
    expect(within(getPopover()).getByText('Filter options')).toBeTruthy();
    // A popover is not a dialog to these queries.
    expect(queryDialog()).toBeNull();
  });

  it('dismisses a popover by its backdrop and by Android back', async () => {
    renderWithPlocks(<FiltersPopover />);
    press('Filters');
    await settle();
    await pressBackdrop();
    expect(queryPopover()).toBeNull();

    press('Filters');
    await settle();
    expect(getPopover()).toBeTruthy();
    await pressAndroidBack();
    expect(queryPopover()).toBeNull();
  });

  it('keeps a popover closed when elements are unmeasurable', async () => {
    setDefaultRect(null);
    renderWithPlocks(<FiltersPopover />);
    press('Filters');
    await settle();
    expect(queryPopover()).toBeNull();
  });

  it('finds the open menu and dismisses it', async () => {
    const onClose = jest.fn();
    renderWithPlocks(<ActionsMenu onClose={onClose} />);
    expect(queryMenu()).toBeNull();
    expect(() => getMenu()).toThrow('Unable to find an open menu');
    await openMenu('Actions');
    expect(within(getMenu()).getAllByRole('menuitem')).toHaveLength(3);
    await pressBackdrop();
    expect(queryMenu()).toBeNull();
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe('toasts (native)', () => {
  it('finds toasts by their message', async () => {
    renderWithPlocks(<SaveToast autoHide={0} />);
    expect(queryToast()).toBeNull();
    expect(() => getToast('Saved')).toThrow('Unable to find a toast named Saved');

    press('Save');
    const toast = await findToast('Saved');
    expect(getToast()).toBe(toast);
    expect(queryToast(/sav/i)).toBe(toast);
    expect(queryToast('Other')).toBeNull();
    expect(within(toast).getByRole('button', { name: 'Close notification' })).toBeTruthy();

    press('Save');
    await settle();
    expect(queryAllToasts('Saved')).toHaveLength(2);
  });
});
