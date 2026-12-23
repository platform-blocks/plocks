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
  pressBackdrop,
  pressEscape,
  pressOutside,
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
} from '@plocks/test-utils/web';
import { ActionsMenu, ConfirmDialog, FiltersPopover, HookDialog, SaveToast } from '../__fixtures__/components';

const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

describe('dialogs (web)', () => {
  it('finds an open dialog by title and scopes queries to it', async () => {
    renderWithPlocks(<ConfirmDialog />);
    expect(queryDialog()).toBeNull();
    expect(() => getDialog()).toThrow('Unable to find an open dialog');

    click('Delete');
    const dialog = await findDialog('Delete project?');
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(getDialog(/delete/i)).toBe(dialog);
    expect(queryDialog('Something else')).toBeNull();
    expect(within(dialog).getByText('This cannot be undone.')).toBeTruthy();

    fireEvent.click(within(dialog).getByRole('button', { name: 'Confirm' }));
    await settle();
    expect(queryDialog()).toBeNull();
  });

  it('finds a dialog opened with useDialog()', async () => {
    renderWithPlocks(<HookDialog />);
    click('Ask');
    expect(within(await findDialog('From a hook')).getByText('Hook body')).toBeTruthy();
  });

  it('closes on Escape', async () => {
    const onClose = jest.fn();
    renderWithPlocks(<ConfirmDialog onClose={onClose} />);
    click('Delete');
    await findDialog();
    await settle();
    await pressEscape();
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(queryDialog()).toBeNull();
  });

  it('closes on a backdrop press', async () => {
    const onClose = jest.fn();
    renderWithPlocks(<ConfirmDialog onClose={onClose} />);
    click('Delete');
    await findDialog();
    await pressBackdrop();
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(queryDialog()).toBeNull();
  });

  it('waits out the exit animation when motion is on', async () => {
    renderWithPlocks(<ConfirmDialog />, { reducedMotion: false });
    click('Delete');
    await findDialog();
    await settle(400);
    await pressEscape();
    await settle(600);
    expect(queryDialog()).toBeNull();
  });
});

describe('popover and menu (web)', () => {
  it('opens a popover, because elements have a box', async () => {
    renderWithPlocks(<FiltersPopover />);
    expect(queryPopover()).toBeNull();
    click('Filters');
    await settle();
    expect(within(getPopover()).getByText('Filter options')).toBeTruthy();
    // A popover is not a modal dialog to these queries.
    expect(queryDialog()).toBeNull();
  });

  it('dismisses a popover by Escape, by an outside press, and by pressBackdrop', async () => {
    renderWithPlocks(<FiltersPopover />);
    click('Filters');
    await settle();
    await pressEscape();
    expect(queryPopover()).toBeNull();

    click('Filters');
    await settle();
    expect(getPopover()).toBeTruthy();
    await pressOutside();
    expect(queryPopover()).toBeNull();

    click('Filters');
    await settle();
    await pressBackdrop();
    expect(queryPopover()).toBeNull();
  });

  it('keeps a popover closed when elements have no box (plain jsdom)', async () => {
    setDefaultRect(null);
    renderWithPlocks(<FiltersPopover />);
    click('Filters');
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
    await pressEscape();
    expect(queryMenu()).toBeNull();
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe('toasts (web)', () => {
  it('finds toasts by their message', async () => {
    renderWithPlocks(<SaveToast autoHide={0} />);
    expect(queryToast()).toBeNull();
    expect(() => getToast('Saved')).toThrow('Unable to find a toast named Saved');

    click('Save');
    const toast = await findToast('Saved');
    expect(getToast()).toBe(toast);
    expect(queryToast(/sav/i)).toBe(toast);
    expect(queryToast('Other')).toBeNull();
    expect(within(toast).getByRole('button', { name: 'Close notification' })).toBeTruthy();

    click('Save');
    await settle();
    expect(queryAllToasts('Saved')).toHaveLength(2);
  });

  it('does not carry the announcer live region into the next test', () => {
    expect(document.querySelector('[data-plocks-announcer]')).toBeNull();
  });
});
