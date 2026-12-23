import uiConfig from '../ui/eslint.config.js';

// @plocks/ui's rules. This package is test tooling, not components: it imports
// @plocks/ui by name (its only way in), and it reads `accessibilityState`,
// `Platform`-level globals and Jest's own globals on purpose.
export default [
  ...uiConfig,
  {
    files: ['src/**/*.{ts,tsx}'],
    languageOptions: {
      globals: {
        jest: 'readonly',
        expect: 'readonly',
        describe: 'readonly',
        it: 'readonly',
        test: 'readonly',
        beforeEach: 'readonly',
        afterEach: 'readonly',
        beforeAll: 'readonly',
        afterAll: 'readonly',
        globalThis: 'readonly',
        Element: 'readonly',
        HTMLElement: 'readonly',
        HTMLInputElement: 'readonly',
        DOMRect: 'readonly',
        IntersectionObserver: 'readonly',
        requestAnimationFrame: 'readonly',
        cancelAnimationFrame: 'readonly',
      },
    },
    rules: {
      // The setup modules and mocks load modules lazily, inside jest.mock factories.
      '@typescript-eslint/no-require-imports': 'off',
    },
  },
];
