/**
 * Jest preset for web DOM tests: plocks components rendered through
 * react-native-web into jsdom, so assertions see the DOM a browser gets
 * (roles, accessible names, ARIA attributes, focus, keyboard).
 *
 *   // jest.web.config.js
 *   module.exports = {
 *     preset: '@plocks/test-utils/web',
 *     testMatch: ['<rootDir>/src/**\/*.web.test.(ts|tsx)'],
 *   };
 *
 * Needs `jest-environment-jsdom`, `react-native-web`, `react-dom` and
 * `@testing-library/react` installed. Files are transformed with the
 * project's own Babel config; Reanimated runs for real here, so that config
 * must include the worklets plugin (babel-preset-expo adds it itself; with
 * @react-native/babel-preset add `react-native-worklets/plugin`).
 */
const path = require('path');

/**
 * Packages Jest must transform: none of these ship CommonJS for the web.
 * Matched as name prefixes, so `react-native` also covers react-native-web,
 * react-native-reanimated, react-native-worklets, ….
 */
const TRANSFORMED_PACKAGES = [
  '(jest-)?react-native',
  '@react-native(-community)?',
  'expo(nent)?',
  '@expo(nent)?/.*',
  '@expo-google-fonts/.*',
  'react-navigation',
  '@react-navigation/.*',
  '@shopify/flash-list',
  '@tabler/.*',
  '@plocks/.*',
];

module.exports = {
  testEnvironment: 'jsdom',
  // Resolve platform files the way a web bundler does: .web.* first.
  moduleFileExtensions: ['web.tsx', 'web.ts', 'web.jsx', 'web.js', 'tsx', 'ts', 'jsx', 'js', 'json'],
  moduleNameMapper: {
    '^react-native$': 'react-native-web',
  },
  transformIgnorePatterns: [
    `node_modules/(?!(?:\\.pnpm/[^/]+/node_modules/)?(?:${TRANSFORMED_PACKAGES.join('|')}))`,
  ],
  // The @plocks packages are ES modules only; see jest-resolver.cjs.
  resolver: path.join(__dirname, '../jest-resolver.cjs'),
  setupFilesAfterEnv: [path.join(__dirname, '../lib/esm/jest-setup-web.js')],
  globals: { __DEV__: true },
};
