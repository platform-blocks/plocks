const path = require('path');

// Web DOM tests (react-native-web in jsdom), on this package's own web setup
// module (src/jest-setup-web.ts); see packages/ui/jest.web.config.cjs.
module.exports = {
  displayName: 'web',
  rootDir: __dirname,
  testEnvironment: 'jsdom',
  testMatch: ['<rootDir>/src/**/__web_tests__/**/*.web.test.(ts|tsx)'],
  testPathIgnorePatterns: ['/node_modules/', '/lib/'],
  moduleFileExtensions: ['web.tsx', 'web.ts', 'web.js', 'tsx', 'ts', 'js', 'jsx', 'json'],
  moduleNameMapper: {
    '^react-native$': 'react-native-web',
    '^@plocks/ui$': path.join(__dirname, '../ui/src/index.ts'),
    '^@plocks/test-utils$': path.join(__dirname, 'src/index.ts'),
    '^@plocks/test-utils/web$': path.join(__dirname, 'src/web/index.ts'),
  },
  transform: {
    '^.+\\.(js|jsx|ts|tsx|mjs|cjs)$': [
      'babel-jest',
      { configFile: path.join(__dirname, 'babel.config.test.cjs'), plugins: ['react-native-worklets/plugin'] },
    ],
  },
  transformIgnorePatterns: [
    'node_modules/(?!(?:\\.pnpm/[^/]+/node_modules/)?(react-native|@react-native|react-native-web|expo|@expo|react-native-svg|@plocks|react-native-reanimated|react-native-worklets|react-native-gesture-handler|react-native-safe-area-context|@tabler)/)',
  ],
  setupFilesAfterEnv: [path.join(__dirname, 'src/jest-setup-web.ts')],
  globals: { __DEV__: true },
};
