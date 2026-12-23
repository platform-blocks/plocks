import { act, fireEvent, waitFor } from '@testing-library/react-native';
import { handleModalRequestClose } from '@plocks/ui';
import type { ReactTestInstance } from 'react-test-renderer';

import { findHosts, hostChildren, hostParent, matchesText, nameOf, roleOf } from './tree';
import type { TextMatch } from './tree';
import { settle } from './timers';

// Overlays render in layers PlocksProvider mounts (a Modal, or the overlay
// host), not next to their trigger, and React Native Testing Library's
// `getByRole` only sees elements marked `accessible`, which the containers
// below are not. These queries search the whole host tree by role instead.

/** A Dialog and the picker sheets are modal; a Popover's dropdown is a `dialog` that is not. */
const isModal = (node: ReactTestInstance): boolean =>
  node.props['aria-modal'] === true || node.props.accessibilityViewIsModal === true;

function dialogs(name?: TextMatch): ReactTestInstance[] {
  return findHosts(
    (node) => roleOf(node) === 'dialog' && isModal(node) && matchesText(nameOf(node), name)
  );
}

function one(found: ReactTestInstance[], what: string, name?: TextMatch): ReactTestInstance {
  if (found.length === 0) {
    throw new Error(`Unable to find ${what}${name === undefined ? '' : ` named ${String(name)}`}.`);
  }
  // The last one mounted is the one on top.
  return found[found.length - 1];
}

/**
 * The open dialog (a `Dialog`, a `useDialog()` dialog, or the sheet a Select
 * or AutoComplete opens on native), or `null`. `name` matches its title or
 * `aria-label`. With several open, the topmost.
 *
 * ```tsx
 * expect(queryDialog('Delete project?')).toBeNull();
 * ```
 */
export function queryDialog(name?: TextMatch): ReactTestInstance | null {
  const found = dialogs(name);
  return found.length ? found[found.length - 1] : null;
}

/**
 * The open dialog; throws when there is none. Scope queries to it with `within`.
 *
 * ```tsx
 * const dialog = getDialog('Delete project?');
 * fireEvent.press(within(dialog).getByRole('button', { name: 'Delete' }));
 * ```
 */
export function getDialog(name?: TextMatch): ReactTestInstance {
  return one(dialogs(name), 'an open dialog', name);
}

/**
 * Waits for a dialog to open and returns it.
 *
 * ```tsx
 * fireEvent.press(screen.getByRole('button', { name: 'Delete' }));
 * const dialog = await findDialog('Delete project?');
 * ```
 */
export function findDialog(name?: TextMatch): Promise<ReactTestInstance> {
  return waitFor(() => getDialog(name));
}

function popovers(): ReactTestInstance[] {
  return findHosts((node) => roleOf(node) === 'dialog' && !isModal(node));
}

/**
 * The open `Popover` dropdown, or `null`. With several open, the topmost.
 *
 * ```tsx
 * expect(queryPopover()).toBeNull();
 * ```
 */
export function queryPopover(): ReactTestInstance | null {
  const found = popovers();
  return found.length ? found[found.length - 1] : null;
}

/**
 * The open `Popover` dropdown; throws when there is none.
 *
 * ```tsx
 * fireEvent.press(screen.getByRole('button', { name: 'Filters' }));
 * await settle();
 * expect(within(getPopover()).getByText('Filter options')).toBeTruthy();
 * ```
 */
export function getPopover(): ReactTestInstance {
  return one(popovers(), 'an open popover');
}

const menus = (): ReactTestInstance[] => findHosts((node) => roleOf(node) === 'menu');

/**
 * The open `Menu` dropdown, or `null`. With a submenu open, the submenu.
 *
 * ```tsx
 * expect(queryMenu()).toBeNull();
 * ```
 */
export function queryMenu(): ReactTestInstance | null {
  const found = menus();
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
export function getMenu(): ReactTestInstance {
  return one(menus(), 'an open menu');
}

function toasts(name?: TextMatch): ReactTestInstance[] {
  // A toast is a `group` named by its title and message.
  return findHosts(
    (node) =>
      roleOf(node) === 'group' &&
      typeof (node.props['aria-label'] ?? node.props.accessibilityLabel) === 'string' &&
      matchesText(nameOf(node), name)
  );
}

/**
 * Every toast on screen, oldest first; `name` narrows them by title and message.
 *
 * ```tsx
 * expect(queryAllToasts()).toHaveLength(2);
 * ```
 */
export function queryAllToasts(name?: TextMatch): ReactTestInstance[] {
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
export function queryToast(name?: TextMatch): ReactTestInstance | null {
  const found = toasts(name);
  return found.length ? found[found.length - 1] : null;
}

/**
 * A toast on screen; throws when there is none.
 *
 * ```tsx
 * fireEvent.press(within(getToast('Archived')).getByRole('button', { name: 'Undo' }));
 * ```
 */
export function getToast(name?: TextMatch): ReactTestInstance {
  return one(toasts(name), 'a toast', name);
}

/**
 * Waits for a toast to appear and returns it.
 *
 * ```tsx
 * fireEvent.press(screen.getByRole('button', { name: 'Save' }));
 * await findToast('Saved');
 * ```
 */
export function findToast(name?: TextMatch): Promise<ReactTestInstance> {
  return waitFor(() => getToast(name));
}

const isPressable = (node: ReactTestInstance): boolean => typeof node.props.onClick === 'function';

/** The pressable that sits behind the topmost overlay: the first one found before it, going up. */
function findBackdrop(): ReactTestInstance | null {
  const overlays = findHosts((node) => roleOf(node) === 'dialog' || roleOf(node) === 'menu');
  let node: ReactTestInstance | null = overlays.length ? overlays[overlays.length - 1] : null;
  for (let depth = 0; node && depth < 4; depth += 1) {
    const parent = hostParent(node);
    if (!parent) return null;
    const siblings = hostChildren(parent);
    const before = siblings.slice(0, siblings.indexOf(node)).filter(isPressable);
    if (before.length) return before[before.length - 1];
    node = parent;
  }
  return null;
}

/**
 * Presses the backdrop behind the topmost overlay — the dimmed area of a
 * dialog or sheet, the invisible "close overlay" area behind a popover or
 * menu — then settles. Throws when no overlay is open.
 *
 * ```tsx
 * await pressBackdrop();
 * expect(queryDialog()).toBeNull();
 * ```
 */
export async function pressBackdrop(): Promise<void> {
  const backdrop = findBackdrop();
  if (!backdrop) throw new Error('pressBackdrop(): no open overlay with a backdrop was found.');
  fireEvent.press(backdrop);
  await settle();
}

/**
 * Presses the Android hardware back button, as the topmost overlay sees it,
 * then settles. A dialog or sheet (a native `Modal`) gets its
 * `onRequestClose`; a popover or menu is dismissed through the layer stack,
 * which is what `BackHandler` calls on a device. Returns nothing; assert on
 * what closed.
 *
 * ```tsx
 * await pressAndroidBack();
 * expect(queryDialog()).toBeNull();
 * ```
 */
export async function pressAndroidBack(): Promise<void> {
  const modals = findHosts(
    (node) => String(node.type) === 'Modal' && node.props.visible !== false && typeof node.props.onRequestClose === 'function'
  );
  await act(async () => {
    if (modals.length) modals[modals.length - 1].props.onRequestClose();
    else handleModalRequestClose();
  });
  await settle();
}
