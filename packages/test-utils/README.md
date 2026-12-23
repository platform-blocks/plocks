# @plocks/test-utils

Jest setup, a render helper and interaction helpers for testing apps and extensions built with plocks (`@plocks/ui` and its add-on packages). It covers both ways of testing React Native code:

| | Native tests | Web DOM tests |
| --- | --- | --- |
| Renderer | `react-test-renderer` (host tree) | `react-native-web` into jsdom (real DOM) |
| Library | `@testing-library/react-native` | `@testing-library/react` |
| Import from | `@plocks/test-utils/native` | `@plocks/test-utils/web` |
| Jest setup | `@plocks/test-utils/jest-setup` | `@plocks/test-utils/jest-setup-web` |
| Jest preset | `@plocks/test-utils` | `@plocks/test-utils/web` |

Each entry point re-exports its Testing Library, so a test file needs one import. The helpers have the same names on both platforms.

## Native setup

```sh
npm install --save-dev @plocks/test-utils @testing-library/react-native
```

Use the preset. It is the React Native preset the project already has (`jest-expo` in an Expo app, otherwise React Native's own) with the setup module and a `transformIgnorePatterns` allowlist for the plocks packages added:

```js
// jest.config.js
module.exports = {
  preset: '@plocks/test-utils',
};
```

Or keep your own preset and add the two parts yourself:

```js
// jest.config.js
module.exports = {
  preset: 'jest-expo',
  setupFilesAfterEnv: ['@plocks/test-utils/jest-setup'],
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?)|expo(nent)?|@expo(nent)?/.*|@react-navigation/.*|@plocks/.*|@tabler/icons-react-native)',
  ],
};
```

```tsx
import { renderWithPlocks, screen, fireEvent, selectOption } from '@plocks/test-utils/native';

test('saves the chosen sport', async () => {
  const onSave = jest.fn();
  renderWithPlocks(<SportForm onSave={onSave} />);

  await selectOption('Sport', 'Tennis');
  fireEvent.press(screen.getByRole('button', { name: 'Save' }));

  expect(onSave).toHaveBeenCalledWith({ sport: 'tennis' });
});
```

The setup module:

- replaces `react-native-reanimated` with a mock in which animations finish at once and shared values persist across renders;
- replaces `react-native-gesture-handler`, which otherwise fails on import for want of its native module;
- replaces `expo-haptics`, `expo-linear-gradient`, `expo-clipboard`, `@react-native-masked-view/masked-view` and `@react-native-async-storage/async-storage` with test doubles, when they are installed;
- makes `measure`, `measureInWindow` and `measureLayout` answer, so Popover, Menu and Tooltip can position themselves and open;
- replaces `requestAnimationFrame` with a cancelable version and drops stray frames after each test.

Every mock is a module under `@plocks/test-utils/mocks/*`. A `jest.mock` of the same module in a test file wins over the one installed here.

## Web setup

```sh
npm install --save-dev @plocks/test-utils @testing-library/react @testing-library/dom jest-environment-jsdom react-native-web react-dom
```

```js
// jest.web.config.js
module.exports = {
  preset: '@plocks/test-utils/web',
  testMatch: ['<rootDir>/src/**/*.web.test.(ts|tsx)'],
};
```

Run it with `jest -c jest.web.config.js`, and keep the web tests out of the native project (`testPathIgnorePatterns`). The preset sets the jsdom environment, maps `react-native` to `react-native-web`, resolves `.web.*` files first, and resolves the ES-module-only plocks packages. Files are transformed with your own Babel config. Reanimated runs for real on web, so that config needs the worklets plugin: `babel-preset-expo` adds it itself; with `@react-native/babel-preset`, add `react-native-worklets/plugin`.

To write the config yourself instead, the three plocks-specific parts are `setupFilesAfterEnv: ['@plocks/test-utils/jest-setup-web']`, `resolver: '@plocks/test-utils/jest-resolver'`, and `@plocks` in the `transformIgnorePatterns` allowlist.

```tsx
import { renderWithPlocks, screen, fireEvent, findDialog, pressEscape, queryDialog } from '@plocks/test-utils/web';

test('the confirmation closes on Escape', async () => {
  renderWithPlocks(<DeleteProject />);

  fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
  expect((await findDialog('Delete project?')).getAttribute('aria-modal')).toBe('true');

  await pressEscape();
  expect(queryDialog()).toBeNull();
});
```

The setup module gives jsdom what a browser has and plocks components use: `matchMedia`, `ResizeObserver`, `IntersectionObserver`, the scroll methods, the `__DEV__` global, and a size for every element (320×40 at the origin) so anchored overlays can be placed. Each is controllable from a test.

## `renderWithPlocks(ui, options)`

Wraps the element in `PlocksProvider`, plus `DialogProvider` and `DialogRenderer`, and returns Testing Library's result with `rerender` kept inside the providers and a `setColorScheme` helper.

| Option | Default | |
| --- | --- | --- |
| `theme` | built-in | A partial override, a pinned scheme, or a `{ light, dark }` pair |
| `colorScheme` | `'light'` | `'light'`, `'dark'`, or `'auto'` to follow the (mocked) OS |
| `direction` | `'ltr'` | `'rtl'` makes `useDirection().isRTL` true and marks `<html dir>` on web |
| `locale`, `fallbackLocale` | `'en'` | |
| `messages` | — | Translations for `locale`; other keys keep the built-in English |
| `i18nResources` | — | Full resources for several locales |
| `reducedMotion` | `true` | Transitions are skipped. `false` runs them; `'system'` follows the OS |
| `overlays` | `true` | The layer Popover, Menu, Tooltip and Select render into |
| `toasts` | `true` | `false`, or `ToastProvider` props |
| `dialogs` | `true` | `false`, or `DialogProvider` props |
| `providerProps` | — | Any other `PlocksProvider` prop; applied last |
| `wrapper` | — | A component rendered inside the providers, around the element |
| `renderOptions` | — | Passed to Testing Library's `render` |

`PlocksTestProvider` and `createPlocksWrapper(options)` give the same wrapper to `renderHook` or another renderer; both are also exported from `@plocks/test-utils`, which needs no Testing Library.

On native, `direction: 'rtl'` logs React Native's "requires app reload" warning; `isRTL` is already true.

## Recipes

Native examples; on web use `fireEvent.click` for `fireEvent.press`.

**Select, AutoComplete, Menu**

```tsx
await selectOption('Sport', 'Tennis');           // open + choose
await openSelect('Sport'); await chooseOption('Tennis');
await fillAutoComplete('City', 'Pr', 'Prague');  // type + choose
await selectMenuItem('Actions', 'Rename');       // open + press
await openMenu('Actions'); await chooseMenuItem('Rename');
```

The first argument is an element or an accessible name.

**Query inside overlays**

Overlays render in layers the provider mounts, not next to their trigger, and on native their containers are invisible to `getByRole`.

```tsx
const dialog = await findDialog('Delete project?');
fireEvent.press(within(dialog).getByRole('button', { name: 'Delete' }));

within(getPopover()).getByText('Filter options');
within(getMenu()).getAllByRole('menuitem');
await findToast('Saved');
expect(queryAllToasts()).toHaveLength(2);
```

`queryDialog` / `queryPopover` / `queryMenu` / `queryToast` return `null` instead of throwing.

**Dismiss an overlay**

```tsx
await pressBackdrop();     // both platforms
await pressAndroidBack();  // native
await pressEscape();       // web
await pressOutside();      // web
```

**Timers and animation**

```tsx
afterEach(() => restoreRealTimers());

test('the toast leaves', async () => {
  enableFakeTimers();
  renderWithPlocks(<SaveButton />);
  fireEvent.press(screen.getByRole('button', { name: 'Save' }));

  await waitForToastToHide('Saved');   // or: await advanceTimers(4000)
  expect(queryToast('Saved')).toBeNull();
});
```

`advanceTimers` moves the fake clock in small steps inside `act`. On web, where the exit animation really runs, one large `jest.advanceTimersByTime` fires the auto-hide timer and stops, leaving the toast on screen; the steps let the animation's frames run. `settle()` waits for pending work under either kind of timer.

**Layout**

```tsx
await fireLayout(screen.getByTestId('rail'), { width: 300, height: 24 });
setElementRect(anchor, { x: 40, y: 200 });   // where an overlay's anchor is
setDefaultRect(null);                        // unmeasurable, the environment's own behaviour
```

Web only: `setMediaQuery('(prefers-color-scheme: dark)', true)` and `fireIntersection(element, true)`.

**Sliders and drags**

```tsx
await dragSlider(screen.getByRole('slider', { name: 'Volume' }), 60);
expect(onChange).toHaveBeenLastCalledWith(60);

await drag(surface, { x: 10, y: 20 }, { x: 310, y: 20 });
```

`dragSlider` reads the range, orientation and thumb size from the slider; pass `{ inverted: true }` for an inverted one. `drag` works on anything built on the library's drag gesture (Knob, Rating, ColorPicker, …).

**Accessibility state**

```tsx
expectA11yState(screen.getByRole('option', { name: 'Tennis' }), { selected: true, disabled: false });
expect(isExpanded(trigger)).toBe(true);
getA11yState(element); // { disabled, selected, expanded, checked, busy }
```

These read `aria-*` attributes on web and either `aria-*` props or `accessibilityState` on native.

## Notes

- A native `Select` and `AutoComplete` open in a sheet, which `getDialog()` finds; on web they are a `combobox` with a `listbox`.
- A toast is a labelled `role="group"`. Pass its message to the toast queries on a screen that has other labelled groups.
- In web tests an overlay stays in the DOM while its exit animation runs. `renderWithPlocks` turns reduced motion on, so there is none unless a test passes `reducedMotion: false`.
- The reanimated mock covers what the plocks packages use. An app that uses more of Reanimated extends it; see `@plocks/test-utils/mocks/reanimated`.
