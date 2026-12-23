/**
 * Jest preset for native tests of an app or package built with plocks.
 *
 *   // jest.config.js
 *   module.exports = { preset: '@plocks/test-utils' };
 *
 * It is the React Native preset the project already has — jest-expo's in an
 * Expo app, otherwise React Native's own — plus what plocks needs on top:
 * the setup module (mocks for the native peers, measurable views) and a
 * `transformIgnorePatterns` allowlist that lets Jest transform the @plocks
 * packages, which ship ES modules.
 *
 * Settings in your own config win over these; `setupFilesAfterEnv` is added
 * to, not replaced. To keep another preset instead, list the setup module
 * yourself: `setupFilesAfterEnv: ['@plocks/test-utils/jest-setup']`.
 */
const path = require('path');

/**
 * Packages Jest must transform: React Native, Expo and plocks code is not
 * shipped as CommonJS. Matched as name prefixes, as in jest-expo's own list,
 * so `react-native` also covers react-native-svg, react-native-reanimated, ….
 */
const TRANSFORMED_PACKAGES = [
  '(jest-)?react-native',
  '@react-native(-community)?',
  'expo(nent)?',
  '@expo(nent)?/.*',
  '@expo-google-fonts/.*',
  'react-navigation',
  '@react-navigation/.*',
  '@sentry/react-native',
  'native-base',
  '@shopify/flash-list',
  '@tabler/icons-react-native',
  '@plocks/.*',
];

const transformIgnorePatterns = [
  `node_modules/(?!(?:\\.pnpm/[^/]+/node_modules/)?(?:${TRANSFORMED_PACKAGES.join('|')}))`,
];

function loadBasePreset() {
  const candidates = ['jest-expo/jest-preset', '@react-native/jest-preset/jest-preset', 'react-native/jest-preset'];
  for (const id of candidates) {
    try {
      // Resolved from the project, so the project's own copy is the one used.
      return require(require.resolve(id, { paths: [process.cwd(), __dirname] }));
    } catch {
      // Not installed; try the next.
    }
  }
  throw new Error(
    "@plocks/test-utils: no React Native Jest preset found. Install 'jest-expo' (Expo) or '@react-native/jest-preset' (React Native 0.81+)."
  );
}

const base = loadBasePreset();

module.exports = {
  ...base,
  transformIgnorePatterns,
  setupFilesAfterEnv: [...(base.setupFilesAfterEnv || []), path.join(__dirname, 'lib/esm/jest-setup.js')],
};

module.exports.transformIgnorePatterns = transformIgnorePatterns;
