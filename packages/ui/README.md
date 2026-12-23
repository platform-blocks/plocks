<p align="center">
  <a href="https://plocks.dev/" rel="noopener" target="_blank"><img height="64" src="https://raw.githubusercontent.com/platform-blocks/plocks/main/brand/png/mark.png" alt="plocks"/></a>
</p>

<h1 align="center">@plocks/ui</h1>

<div align="center">

[![license](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/platform-blocks/plocks/blob/HEAD/LICENSE)
[![npm](https://img.shields.io/npm/v/@plocks/ui)](https://www.npmjs.com/package/@plocks/ui)
[![Discord](https://img.shields.io/badge/Chat%20on-Discord-%235865f2)](https://discord.gg/kbHjwzgXbc)

</div>

A comprehensive React Native UI component library for building accessible, themeable, and cross-platform mobile and web applications. Part of the [plocks](https://plocks.dev/) ecosystem.

## Features

- **100+ components** — Inputs, navigation, data display, overlays, layout, and more
- **Cross-platform** — iOS, Android, and Web from a single codebase
- **Themeable** — Built-in light and dark themes with full customization via `createTheme`
- **Accessible** — Screen reader, keyboard navigation, and RTL support out of the box
- **Animated** — Smooth interactions powered by `react-native-reanimated`
- **Haptics** — Optional feedback via `expo-haptics`
- **i18n ready** — Built-in internationalization with `I18nProvider`
- **Tree-shakeable** — ESM and CJS builds with no side effects

## More packages

Install these alongside `@plocks/ui` for more:

| Package | Contents |
| --- | --- |
| `@plocks/dates` | Calendar and date, month, year and time pickers |
| `@plocks/charts` | Charts that size themselves to their container |
| `@plocks/code` | `CodeBlock` with syntax highlighting, and `Markdown` |
| `@plocks/media` | `AudioPlayer`, `Video`, and sound feedback |
| `@plocks/carousel` | `Carousel` |
| `@plocks/spotlight` | A ⌘K command palette |

## Installation

```bash
npm install @plocks/ui
```

On Expo, install the peers with `npx expo install` so the versions match your SDK:

```bash
npx expo install react-native-reanimated react-native-safe-area-context react-native-svg
```

### Peer dependencies

The built-in `Icon` glyphs are included in `@plocks/ui`; Tabler is only needed if you choose to use additional Tabler icons yourself.

| Package | Version |
| --- | --- |
| `react` | `>=18.0.0 <20.0.0` |
| `react-native` | `>=0.79.0` |
| `react-native-reanimated` | `>=3.5.0` |
| `react-native-safe-area-context` | `>=4.5.0` |
| `react-native-svg` | `>=13.0.0` |

`@plocks/ui` is ESM-only. Use `import` or a React Native/Expo bundler; CommonJS `require('@plocks/ui')` is no longer supported.

### Optional integrations

These are lazily required and only needed when you use features that depend on them:

`expo-clipboard` · `expo-document-picker` · `expo-haptics` · `expo-linear-gradient` · `expo-navigation-bar` · `expo-status-bar` · `react-native-gesture-handler` · `react-native-worklets` · `@react-native-masked-view/masked-view` · `@shopify/flash-list`

They are declared as optional peer dependencies (see `peerDependenciesMeta` in `package.json`) with the minimum versions that work.

## Quick start

```tsx
import { PlocksProvider, Button } from '@plocks/ui';

export function App() {
  return (
    <PlocksProvider>
      <Button title="Hello" />
    </PlocksProvider>
  );
}
```

## Components

Every name below links to its documentation page, with live examples and a full prop table.

### Layout
[`AppShell`](https://plocks.dev/ui/AppShell) · [`Block`](https://plocks.dev/ui/Block) · [`Surface`](https://plocks.dev/ui/Surface) · [`Flex`](https://plocks.dev/ui/Flex) · [`Grid`](https://plocks.dev/ui/Grid) · [`Masonry`](https://plocks.dev/ui/Masonry) · [`Space`](https://plocks.dev/ui/Space) · `Row` · `Column` · `KeyboardAwareLayout` · `BottomAppBar`

### Typography
[`Text`](https://plocks.dev/ui/Text) · [`Title`](https://plocks.dev/ui/Title) · [`Highlight`](https://plocks.dev/ui/Highlight) · [`GradientText`](https://plocks.dev/ui/GradientText) · [`ShimmerText`](https://plocks.dev/ui/ShimmerText) · [`Blockquote`](https://plocks.dev/ui/Blockquote) · [`Markdown`](https://plocks.dev/code/Markdown) · [`KeyCap`](https://plocks.dev/ui/KeyCap)

`Text` also ships semantic aliases: `H1`–`H6`, `P`, `Small`, `Strong`, `Bold`, `Italic`, `Underline`, `Code`, `Kbd`, `Mark`, `Cite`, `Sub`, `Sup`.

### Forms & inputs
[`Button`](https://plocks.dev/ui/Button) · [`BrandButton`](https://plocks.dev/brands/BrandButton) · [`Input`](https://plocks.dev/ui/Input) · [`TextArea`](https://plocks.dev/ui/TextArea) · [`NumberInput`](https://plocks.dev/ui/NumberInput) · [`PinInput`](https://plocks.dev/ui/PinInput) · [`PhoneInput`](https://plocks.dev/ui/PhoneInput) · [`Search`](https://plocks.dev/ui/Search) · [`Select`](https://plocks.dev/ui/Select) · [`AutoComplete`](https://plocks.dev/ui/AutoComplete) · [`Checkbox`](https://plocks.dev/ui/Checkbox) · [`Radio`](https://plocks.dev/ui/Radio) · [`Switch`](https://plocks.dev/ui/Switch) · [`Toggle`](https://plocks.dev/ui/Toggle) · [`SegmentedControl`](https://plocks.dev/ui/SegmentedControl) · [`Slider`](https://plocks.dev/ui/Slider) · [`Knob`](https://plocks.dev/ui/Knob) · [`Joystick`](https://plocks.dev/ui/Joystick) · [`Rating`](https://plocks.dev/ui/Rating) · [`FileInput`](https://plocks.dev/ui/FileInput) · [`ColorInput`](https://plocks.dev/ui/ColorInput) · [`ColorPicker`](https://plocks.dev/ui/ColorPicker) · [`ColorSwatch`](https://plocks.dev/ui/ColorSwatch) · [`ControlField`](https://plocks.dev/ui/ControlField) · [`Form`](https://plocks.dev/ui/Form)

`PasswordInput` (from `Input`), `RangeSlider` (from `Slider`), and `ToggleButton` / `ToggleGroup` / `ToggleBar` (from `Toggle`) are exported alongside their base components.

### Dates & time
[`Calendar`](https://plocks.dev/dates/Calendar) · [`MiniCalendar`](https://plocks.dev/dates/MiniCalendar) · [`DatePicker`](https://plocks.dev/dates/DatePicker) · [`DatePickerInput`](https://plocks.dev/dates/DatePickerInput) · [`MonthPicker`](https://plocks.dev/dates/MonthPicker) · [`MonthPickerInput`](https://plocks.dev/dates/MonthPickerInput) · [`YearPicker`](https://plocks.dev/dates/YearPicker) · [`YearPickerInput`](https://plocks.dev/dates/YearPickerInput) · [`TimePicker`](https://plocks.dev/dates/TimePicker) · [`TimePickerInput`](https://plocks.dev/dates/TimePickerInput)

### Navigation
[`Tabs`](https://plocks.dev/ui/Tabs) · [`Menu`](https://plocks.dev/ui/Menu) · [`MenuItemButton`](https://plocks.dev/ui/MenuItemButton) · [`Breadcrumbs`](https://plocks.dev/ui/Breadcrumbs) · [`Pagination`](https://plocks.dev/ui/Pagination) · [`Stepper`](https://plocks.dev/ui/Stepper) · [`Link`](https://plocks.dev/ui/Link) · [`TableOfContents`](https://plocks.dev/ui/TableOfContents)

### Data display
[`DataTable`](https://plocks.dev/ui/DataTable) · [`Table`](https://plocks.dev/ui/Table) · [`DataList`](https://plocks.dev/ui/DataList) · [`ListGroup`](https://plocks.dev/ui/ListGroup) · [`Card`](https://plocks.dev/ui/Card) · [`Avatar`](https://plocks.dev/ui/Avatar) · [`Badge`](https://plocks.dev/ui/Badge) · [`Indicator`](https://plocks.dev/ui/Indicator) · [`Chip`](https://plocks.dev/ui/Chip) · [`Timeline`](https://plocks.dev/ui/Timeline) · [`Tree`](https://plocks.dev/ui/Tree) · [`RollingNumber`](https://plocks.dev/ui/RollingNumber) · [`Accordion`](https://plocks.dev/ui/Accordion)

### Feedback
[`Alert`](https://plocks.dev/ui/Alert) · [`Toast`](https://plocks.dev/ui/Toast) · [`Progress`](https://plocks.dev/ui/Progress) · [`Ring`](https://plocks.dev/ui/Ring) · [`Skeleton`](https://plocks.dev/ui/Skeleton) · [`Loader`](https://plocks.dev/ui/Loader) · [`LoadingOverlay`](https://plocks.dev/ui/LoadingOverlay) · `Gauge` · `Notice`

### Overlays
[`Dialog`](https://plocks.dev/ui/Dialog) · [`Tooltip`](https://plocks.dev/ui/Tooltip) · [`Popover`](https://plocks.dev/ui/Popover) · [`ContextMenu`](https://plocks.dev/ui/ContextMenu) · [`Overlay`](https://plocks.dev/ui/Overlay) · [`Spotlight`](https://plocks.dev/spotlight/Spotlight) · `FloatingActions`

### Media
[`Icon`](https://plocks.dev/ui/Icon) · [`IconButton`](https://plocks.dev/ui/IconButton) · [`BrandIcon`](https://plocks.dev/brands/BrandIcon) · [`Image`](https://plocks.dev/ui/Image) · [`Carousel`](https://plocks.dev/carousel/Carousel) · [`Lightbox`](https://plocks.dev/ui/Lightbox) · [`Video`](https://plocks.dev/media/Video) · [`AudioPlayer`](https://plocks.dev/media/AudioPlayer) · [`Waveform`](https://plocks.dev/ui/Waveform)

### Utilities
[`Collapse`](https://plocks.dev/ui/Collapse) · [`Divider`](https://plocks.dev/ui/Divider) · [`CodeBlock`](https://plocks.dev/code/CodeBlock) · [`CopyButton`](https://plocks.dev/ui/CopyButton) · [`QRCode`](https://plocks.dev/qrcode/QRCode) · [`Spoiler`](https://plocks.dev/ui/Spoiler)

### App store & marketplace badges
Ready-made buttons and badges for App Store, Google Play, Microsoft Store, Amazon, Spotify, Apple Music, YouTube, Discord, GitHub, and 20+ more — see [`BrandButton`](https://plocks.dev/brands/BrandButton) and [`BrandIcon`](https://plocks.dev/brands/BrandIcon).

### Charts
30 chart types (line, bar, area, pie, donut, candlestick, sankey, heatmap, and more) ship in the companion [`@plocks/charts`](https://www.npmjs.com/package/@plocks/charts) package — browse them at [plocks.dev/charts](https://plocks.dev/charts/).

## Hooks

| Hook | Description |
| --- | --- |
| [`useClipboard`](https://plocks.dev/hooks/useClipboard) | Copy text to clipboard |
| [`useControllableState`](https://plocks.dev/hooks/useControllableState) | Controlled / uncontrolled value state |
| [`useDebouncedCallback`](https://plocks.dev/hooks/useDebouncedCallback) | Debounced function wrapper with cancel / flush |
| [`useDebouncedValue`](https://plocks.dev/hooks/useDebouncedValue) | Debounced copy of a changing value |
| [`useDeviceInfo`](https://plocks.dev/hooks/useDeviceInfo) | Device and platform information |
| [`useDisclosure`](https://plocks.dev/hooks/useDisclosure) | Boolean open / close / toggle state |
| [`useEscapeKey`](https://plocks.dev/hooks/useEscapeKey) | Escape key handler |
| [`useGlobalHotkeys`](https://plocks.dev/hooks/useGlobalHotkeys) | Global keyboard shortcuts |
| [`useHotkeys`](https://plocks.dev/hooks/useHotkeys) | Scoped keyboard shortcuts |
| [`useHaptics`](https://plocks.dev/hooks/useHaptics) | Haptic feedback control |
| `useHapticsSettings` | Haptics configuration |
| [`useHover`](https://plocks.dev/hooks/useHover) | Cross-platform hover state and handlers |
| [`useMaskedInput`](https://plocks.dev/hooks/useMaskedInput) | Input masking |
| [`useMediaQuery`](https://plocks.dev/hooks/useMediaQuery) | Media queries on web, dimension queries on native |
| [`useOverlayMode`](https://plocks.dev/hooks/useOverlayMode) | Overlay UI state |
| [`useScrollSpy`](https://plocks.dev/hooks/useScrollSpy) | Scroll position tracking |
| `useSoundHaptics` | Sound system's `triggerHaptic` wrapper |
| [`useSpotlightToggle`](https://plocks.dev/hooks/useSpotlightToggle) | Spotlight tutorial control |
| [`useTitleRegistration`](https://plocks.dev/hooks/useTitleRegistration) | Register headings with the title registry |
| [`useToggleColorScheme`](https://plocks.dev/hooks/useToggleColorScheme) | Dark / light mode toggle |

## Theming

Create custom themes or extend the defaults:

```tsx
import { PlocksProvider, createTheme } from '@plocks/ui';

const theme = createTheme({
  colors: { primary: '#6366f1' },
});

export function App() {
  return (
    <PlocksProvider theme={theme}>
      {/* ... */}
    </PlocksProvider>
  );
}
```

A partial theme is merged onto the built-in theme of the current color scheme, so it keeps
light/dark switching. For different overrides per scheme, pass a pair:
`<PlocksProvider theme={{ light: lightOverrides, dark: darkOverrides }}>`.

### Titles and group labels

Text that labels a group of items, like a sheet title above options or a menu section header,
steps back from the items it labels, so it never reads as one more option. Two text roles
control it:

| Role | Used by | Default |
| --- | --- | --- |
| `panelTitle` | Select / AutoComplete mobile sheet, DrawerNavigator, DataTable filter popover | secondary, `sm`, 600 |
| `sectionLabel` | Menu.Label, AutoComplete and Spotlight groups, ControlField.Group, nested Tree headings | secondary, `sm`, 600, uppercase, 0.5 tracking |

Change a role for every component at once through `textRoles`, field by field. For example,
to restore primary-colored `md` sheet titles and turn off the caps on section labels:

```tsx
const theme = createTheme({
  textRoles: {
    panelTitle: { color: 'primary', fontSize: 'md' },
    sectionLabel: { uppercase: false },
  },
});
```

`color` takes a `theme.text` role, a palette token, or any CSS color. Use a role in your own
UI with `<Text textRole="sectionLabel">`, or with `resolveTextRole(theme, 'sectionLabel')` for
a raw React Native `Text`. To restyle a single instance, use the component's slot prop
(`groupLabelProps`, `titleProps`, `textProps`).

### No-flash color scheme for static / server rendering

Put the scheme variables and the color-scheme script in the document head, so a prerendered page
is in the reader's scheme at first paint (before hydration):

```tsx
import { BUILT_IN_DARK_THEME, DEFAULT_THEME, createThemeColorVariablesCss, getColorSchemeScript } from '@plocks/ui';

<head>
  <style dangerouslySetInnerHTML={{ __html: createThemeColorVariablesCss(DEFAULT_THEME, BUILT_IN_DARK_THEME) }} />
  <script dangerouslySetInnerHTML={{ __html: getColorSchemeScript() }} />
</head>
```

`getColorSchemeScript()` reads the mode `PlocksProvider` persists with `themeModeConfig` (`localStorage`
`plocks-theme-mode`, falling back to `prefers-color-scheme`) and stamps
`<html data-plocks-color-scheme="light|dark">` plus the `plocks-light|dark` class
for an explicit choice — the same marker the providers set after hydration. Pair it with
`colorsAsCssVariables` on `PlocksProvider`.

## Documentation

Full documentation, interactive examples, and component playground are available at [plocks.dev](https://plocks.dev).

- [Getting started](https://plocks.dev/getting-started/)
- [Component gallery](https://plocks.dev/components/)
- [Charts](https://plocks.dev/charts/)
- [Hooks](https://plocks.dev/hooks/)
- [Accessibility](https://plocks.dev/accessibility/)
- [Localization](https://plocks.dev/localization/)
- [FAQ](https://plocks.dev/faq/)
- [llms.txt](https://plocks.dev/llms.txt) — Full API reference for LLMs and AI assistants

## Contributing

See the [contributing guide](https://github.com/platform-blocks/plocks/blob/main/CONTRIBUTING.md) for setup instructions.

## License

[MIT](https://github.com/platform-blocks/plocks/blob/main/LICENSE) © [Josh Stovall](https://github.com/joshstovall)
