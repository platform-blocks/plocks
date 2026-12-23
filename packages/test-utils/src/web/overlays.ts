import { fireEvent, screen, waitFor } from '@testing-library/react';

import { settle } from './timers';

/** Matches an accessible name exactly (string) or by pattern (RegExp). */
export type TextMatch = string | RegExp;

// Overlays render in layers PlocksProvider mounts, not next to their trigger,
// so these query the whole document (`screen`), never a container.

const byName = (name?: TextMatch) => (name === undefined ? undefined : { name });

/** A Dialog and the picker sheets are modal; a Popover's dropdown is a `dialog` that is not. */
const isModal = (element: HTMLElement): boolean => element.getAttribute('aria-modal') === 'true';

const dialogs = (name?: TextMatch): HTMLElement[] => screen.queryAllByRole('dialog', byName(name)).filter(isModal);

function one(found: HTMLElement[], what: string, name?: TextMatch): HTMLElement {
  if (found.length === 0) {
    throw new Error(`Unable to find ${what}${name === undefined ? '' : ` named ${String(name)}`}.`);
  }
  // The last one in the document is the one on top.
  return found[found.length - 1];
}

/**
 * The open modal dialog (`role="dialog"` with `aria-modal="true"`), or `null`.
 * `name` matches its title. With several open, the topmost. While an exit
 * animation runs the dialog is still in the DOM; `settle()` first, or render
 * with reduced motion (the default).
 *
 * ```tsx
 * expect(queryDialog('Delete project?')).toBeNull();
 * ```
 */
export function queryDialog(name?: TextMatch): HTMLElement | null {
  const found = dialogs(name);
  return found.length ? found[found.length - 1] : null;
}

/**
 * The open modal dialog; throws when there is none. Scope queries to it with `within`.
 *
 * ```tsx
 * const dialog = getDialog('Delete project?');
 * fireEvent.click(within(dialog).getByRole('button', { name: 'Delete' }));
 * ```
 */
export function getDialog(name?: TextMatch): HTMLElement {
  return one(dialogs(name), 'an open dialog', name);
}

/**
 * Waits for a dialog to open and returns it.
 *
 * ```tsx
 * fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
 * const dialog = await findDialog('Delete project?');
 * ```
 */
export function findDialog(name?: TextMatch): Promise<HTMLElement> {
  return waitFor(() => getDialog(name));
}

const popovers = (): HTMLElement[] => screen.queryAllByRole('dialog').filter((element) => !isModal(element));

/**
 * The open `Popover` dropdown, or `null`. With several open, the topmost.
 *
 * ```tsx
 * expect(queryPopover()).toBeNull();
 * ```
 */
export function queryPopover(): HTMLElement | null {
  const found = popovers();
  return found.length ? found[found.length - 1] : null;
}

/**
 * The open `Popover` dropdown; throws when there is none.
 *
 * ```tsx
 * fireEvent.click(screen.getByRole('button', { name: 'Filters' }));
 * await settle();
 * expect(within(getPopover()).getByText('Filter options')).toBeTruthy();
 * ```
 */
export function getPopover(): HTMLElement {
  return one(popovers(), 'an open popover');
}

/**
 * The open `Menu` dropdown (`role="menu"`), or `null`. With a submenu open, the submenu.
 *
 * ```tsx
 * expect(queryMenu()).toBeNull();
 * ```
 */
export function queryMenu(): HTMLElement | null {
  const found = screen.queryAllByRole('menu');
  return found.length ? found[found.length - 1] : null;
}

/**
 * The open `Menu` dropdown; throws when there is none.
 *
 * ```tsx
 * await openMenu('Actions');
 * expect(within(getMenu()).getAllByRole('menuitem')).toHaveLength(3);
 * ```
 */
export function getMenu(): HTMLElement {
  return one(screen.queryAllByRole('menu'), 'an open menu');
}

// A toast is a `group` named by its title and message.
const toasts = (name?: TextMatch): HTMLElement[] =>
  screen.queryAllByRole('group', byName(name)).filter((element) => element.hasAttribute('aria-label'));

/**
 * Every toast on screen, oldest first; `name` narrows them by title and
 * message. A toast is a labelled `role="group"`, so pass `name` on a screen
 * that has other labelled groups.
 *
 * ```tsx
 * expect(queryAllToasts()).toHaveLength(2);
 * ```
 */
export function queryAllToasts(name?: TextMatch): HTMLElement[] {
  return toasts(name);
}

/**
 * A toast on screen, or `null`. `name` matches its title and message
 * (`'Saved'`, `'Upload failed. Try again'`, or a pattern).
 *
 * ```tsx
 * expect(queryToast('Saved')).toBeNull();
 * ```
 */
export function queryToast(name?: TextMatch): HTMLElement | null {
  const found = toasts(name);
  return found.length ? found[found.length - 1] : null;
}

/**
 * A toast on screen; throws when there is none.
 *
 * ```tsx
 * fireEvent.click(within(getToast('Archived')).getByRole('button', { name: 'Undo' }));
 * ```
 */
export function getToast(name?: TextMatch): HTMLElement {
  return one(toasts(name), 'a toast', name);
}

/**
 * Waits for a toast to appear and returns it.
 *
 * ```tsx
 * fireEvent.click(screen.getByRole('button', { name: 'Save' }));
 * await findToast('Saved');
 * ```
 */
export function findToast(name?: TextMatch): Promise<HTMLElement> {
  return waitFor(() => getToast(name));
}

/**
 * Presses Escape where the keyboard focus is (or on `target`), then settles.
 * The topmost overlay that accepts Escape closes; the ones under it stay.
 *
 * ```tsx
 * await pressEscape();
 * expect(queryDialog()).toBeNull();
 * ```
 */
export async function pressEscape(target?: Element): Promise<void> {
  const element = target ?? document.activeElement ?? document.body;
  fireEvent.keyDown(element, { key: 'Escape', code: 'Escape', keyCode: 27 });
  fireEvent.keyUp(element, { key: 'Escape', code: 'Escape', keyCode: 27 });
  await settle();
}

/**
 * Presses outside every overlay (on `<body>`, or on `target`), then settles.
 * A popover, menu or dropdown that closes on an outside press closes; a modal
 * dialog does not — it has a backdrop, see {@link pressBackdrop}.
 *
 * ```tsx
 * await pressOutside();
 * expect(queryPopover()).toBeNull();
 * ```
 */
export async function pressOutside(target: Element = document.body): Promise<void> {
  fireEvent.pointerDown(target);
  fireEvent.mouseDown(target);
  fireEvent.pointerUp(target);
  fireEvent.mouseUp(target);
  fireEvent.click(target);
  await settle();
}

/**
 * Presses the backdrop behind the topmost dialog or sheet, then settles. With
 * no modal open it presses outside instead, which is what dismisses a popover
 * or menu on web.
 *
 * ```tsx
 * await pressBackdrop();
 * expect(queryDialog()).toBeNull();
 * ```
 */
export async function pressBackdrop(): Promise<void> {
  const backdrops = document.querySelectorAll('[data-testid$="backdrop"]');
  if (backdrops.length === 0) {
    await pressOutside();
    return;
  }
  fireEvent.click(backdrops[backdrops.length - 1]);
  await settle();
}
