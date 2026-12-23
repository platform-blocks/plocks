const path = require('path');

// Native tests. The package tests itself the way a consumer uses it: its own
// setup module (src/jest-setup.ts) and helpers, against @plocks/ui's source.
module.exports = {
  preset: '@react-native/jest-preset',
  moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx', 'json'],
  testMatch: ['**/__tests__/**/*.test.(ts|tsx|js)'],
  testPathIgnorePatterns: ['/node_modules/', '/lib/', '/__web_tests__/'],
  transform: {
    '^.+\\.(js|jsx|ts|tsx)$': ['babel-jest', { configFile: path.join(__dirname, 'babel.config.test.cjs') }],
  },
  transformIgnorePatterns: [
    'node_modules/(?!(?:\\.pnpm/[^/]+/node_modules/)?(react-native|@react-native|expo|@expo|react-native-svg|@plocks|react-native-reanimated|react-native-worklets|react-native-gesture-handler|react-native-safe-area-context|@react-navigation|@shopify|@tabler)/)',
  ],
  setupFilesAfterEnv: [path.join(__dirname, 'src/jest-setup.ts')],
  moduleNameMapper: {
    '^@plocks/ui$': path.join(__dirname, '../ui/src/index.ts'),
    // An add-on package, to check the mocks cover more than @plocks/ui itself.
    '^@plocks/charts$': path.join(__dirname, '../charts/src/index.ts'),
    '^@plocks/test-utils$': path.join(__dirname, 'src/index.ts'),
    '^@plocks/test-utils/native$': path.join(__dirname, 'src/native/index.ts'),
    '^@plocks/test-utils/mocks/(.*)$': path.join(__dirname, 'src/mocks/$1.ts'),
  },
  testEnvironment: 'node',
  globals: { __DEV__: true },
};
