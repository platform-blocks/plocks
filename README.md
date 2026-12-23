<p align="center">
  <a href="https://plocks.dev/" rel="noopener" target="_blank">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="./brand/svg/lockup-dark.svg" />
      <img src="./brand/svg/lockup.svg" alt="plocks" width="300" />
    </picture>
  </a>
</p>

<div align="center">

[![license](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/platform-blocks/plocks/blob/HEAD/LICENSE)
[![Discord](https://img.shields.io/badge/Chat%20on-Discord-%235865f2)](https://discord.gg/kbHjwzgXbc)
[![X](https://img.shields.io/badge/Follow-%40plocks__ui-000000?logo=x&logoColor=white)](https://x.com/plocks_ui)

</div>

[plocks](https://plocks.dev/) is a React Native UI component library for building intuitive, accessible, and highly customizable mobile and web applications.

## Packages

| Package | Description | Version |
| --- | --- | --- |
| [`@plocks/ui`](./packages/ui) | 100+ components — inputs, navigation, overlays, layout, theming, and more | [![npm](https://img.shields.io/npm/v/@plocks/ui)](https://www.npmjs.com/package/@plocks/ui) |
| [`@plocks/dates`](./packages/dates) | Calendars and date, month, year and time pickers | [![npm](https://img.shields.io/npm/v/@plocks/dates)](https://www.npmjs.com/package/@plocks/dates) |
| [`@plocks/schedule`](./packages/schedule) | Event calendar with month, week, day, agenda, year and resource views | [![npm](https://img.shields.io/npm/v/@plocks/schedule)](https://www.npmjs.com/package/@plocks/schedule) |
| [`@plocks/charts`](./packages/charts) | 30 data visualization chart types with animations and interactions | [![npm](https://img.shields.io/npm/v/@plocks/charts)](https://www.npmjs.com/package/@plocks/charts) |
| [`@plocks/code`](./packages/code) | `CodeBlock` with syntax highlighting, and `Markdown` | [![npm](https://img.shields.io/npm/v/@plocks/code)](https://www.npmjs.com/package/@plocks/code) |
| [`@plocks/media`](./packages/media) | `AudioPlayer`, `Video`, and sound feedback | [![npm](https://img.shields.io/npm/v/@plocks/media)](https://www.npmjs.com/package/@plocks/media) |
| [`@plocks/carousel`](./packages/carousel) | A swipeable `Carousel` | [![npm](https://img.shields.io/npm/v/@plocks/carousel)](https://www.npmjs.com/package/@plocks/carousel) |
| [`@plocks/spotlight`](./packages/spotlight) | A ⌘K command palette | [![npm](https://img.shields.io/npm/v/@plocks/spotlight)](https://www.npmjs.com/package/@plocks/spotlight) |
| [`@plocks/brands`](./packages/brands) | Brand icons and buttons | [![npm](https://img.shields.io/npm/v/@plocks/brands)](https://www.npmjs.com/package/@plocks/brands) |
| [`@plocks/qrcode`](./packages/qrcode) | Themeable QR codes | [![npm](https://img.shields.io/npm/v/@plocks/qrcode)](https://www.npmjs.com/package/@plocks/qrcode) |
| [`@plocks/emoji-picker`](./packages/emoji-picker) | Searchable emoji picker | [![npm](https://img.shields.io/npm/v/@plocks/emoji-picker)](https://www.npmjs.com/package/@plocks/emoji-picker) |
| [`@plocks/test-utils`](./packages/test-utils) | Jest presets and test helpers for native and web | [![npm](https://img.shields.io/npm/v/@plocks/test-utils)](https://www.npmjs.com/package/@plocks/test-utils) |
| [`@plocks/mcp-server`](./packages/mcp-server) | MCP server that gives coding agents the component docs | [![npm](https://img.shields.io/npm/v/@plocks/mcp-server)](https://www.npmjs.com/package/@plocks/mcp-server) |
| [`@plocks/ui-snack`](./packages/ui-snack) | Curated bundle for Expo Snack examples | [![npm](https://img.shields.io/npm/v/@plocks/ui-snack)](https://www.npmjs.com/package/@plocks/ui-snack) |
| [`create-plocks`](./packages/create-plocks) | Template based app generator | [![npm](https://img.shields.io/npm/v/create-plocks)](https://www.npmjs.com/package/create-plocks) |

## Installation

Start a new app from a template:

```sh
npm create plocks@latest
```

Or add plocks to an existing app:

```sh
npm i @plocks/ui
```

Add the other packages you use alongside it, e.g. `npm i @plocks/dates @plocks/charts`.

Then install the peer dependencies your app provides — on Expo, use `expo install` so the versions match your SDK:

```sh
npx expo install react-native-reanimated react-native-safe-area-context react-native-svg
```

The built-in `Icon` glyphs ship with `@plocks/ui`. See the [package README](./packages/ui/README.md#peer-dependencies) for the full peer list.

## Key features

- **Cross-platform** — iOS, Android, and Web from a single codebase
- **100+ UI components** — Inputs, navigation, overlays, layout, and more in `@plocks/ui`
- **30 chart types** — Bar, Line, Area, Pie, Scatter, Radar, Heatmap, and more
- **Themeable** — Built-in light/dark themes with full customization support
- **Accessible** — Screen reader, keyboard navigation, and RTL support
- **Animated** — Smooth transitions powered by `react-native-reanimated`
- **Tree-shakeable** — Optimized ESM builds

## Documentation

Full documentation and examples are available at [plocks.dev](https://plocks.dev).

Full example apps are maintained in the separate `examples` checkout. The [examples gallery](https://plocks.dev/examples/) links to live web demos and source pages, such as the [Weather demo](https://plocks.dev/demos/weather/) and its [source](https://plocks.dev/demos/weather/source.html). Build both repositories as siblings with `npm run site:build-with-demos`; the docs deployment workflow publishes the apps at `/demos/<app>/` and their source at `/demos/<app>/source.html`.

- [Getting started](https://plocks.dev/getting-started/)
- [Component gallery](https://plocks.dev/components/)
- [Theming](https://plocks.dev/theming/)
- [Accessibility](https://plocks.dev/accessibility/)
- [llms.txt](https://plocks.dev/llms.txt) — Documentation index for LLMs and AI assistants,
  linking a standalone Markdown page per component, chart, hook, guide, and FAQ entry.
  [llms-small.txt](https://plocks.dev/llms-small.txt) is every API in one compact file
  (imports, own props, one example each), [llms-full.txt](https://plocks.dev/llms-full.txt)
  is everything in full; [plocks.dev/llms](https://plocks.dev/llms/) explains the layout.

## Contributing

Read the [contributing guide](CONTRIBUTING.md) to learn how to set up the development environment.

See the [changelog](CHANGELOG.md) for release notes.

## License

This project is licensed under the [MIT License](LICENSE).
