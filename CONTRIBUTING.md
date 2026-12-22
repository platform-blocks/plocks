# Contributing to plocks

Issues and pull requests are welcome. The [contribution guide](https://plocks.dev/contribute) covers the repository layout and the workflow for components, demos, and documentation.

## Run the docs locally

From this repository root:

```sh
npm install
npm run dev
```

The docs app uses the local workspace packages, so edits to a component are visible there. Run the relevant package checks before opening a pull request; for the core UI package:

```sh
npm run ui:typecheck
npm run ui:lint
npm run ui:test
```

## Full example apps

The standalone apps live in a separate examples checkout. If you have that checkout, place it beside `plocks` and follow its README. The docs site can bundle the apps and their source pages with `npm run site:build-with-demos`.

## Coordinating a release

Run `npm run release:check` from the repository root with the companion
`skills` checkout beside it. The dry run regenerates the API data, checks it
against the catalog and skills, tests and builds the packages, and inspects
their npm tarballs. If generated skill references have changed, run
`npm run skills:generate` and include the updates in the companion release.
Hosted CI reads the skills repository's default branch, so land those updates
before running the release through CI.

After preparing a new package version, run `npm run templates:sync` with the sibling `templates/*` checkouts present, then `npm run templates:check`. Review and land those starter changes with the release. Each starter also checks npm daily and accepts a `plocks-release` repository dispatch (or a manual version); its update workflow installs, typechecks, exports web, and opens a dependency-update PR. Repository Actions must be allowed to create pull requests. Updates do not merge automatically.

Docs reference pages use generated concrete routes with page-local JSON. Run
`npm run demos:generate` before starting or exporting docs. Keep the Expo Router
web `asyncRoutes` option enabled; otherwise Metro puts those pages back in the
initial bundle. `npm run docs:data:check` guards the compact navigation manifest.
The static export removes Expo's duplicate `(reference)` URL aliases after
verifying their canonical counterparts exist. `npm run check-prerender -w
apps/docs` checks the published pages after export.
