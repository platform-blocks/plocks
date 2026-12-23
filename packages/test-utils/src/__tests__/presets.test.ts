import path from 'path';

const root = path.join(__dirname, '../..');
const native = require(path.join(root, 'jest-preset.cjs'));
const web = require(path.join(root, 'web/jest-preset.cjs'));
const resolver = require(path.join(root, 'jest-resolver.cjs'));
const pkg = require(path.join(root, 'package.json'));

const ignored = (preset: { transformIgnorePatterns: string[] }, file: string) =>
  preset.transformIgnorePatterns.some((pattern) => new RegExp(pattern).test(file));

describe('jest presets', () => {
  it('native: extends the React Native preset with the setup module', () => {
    expect(native.setupFilesAfterEnv).toEqual([path.join(root, 'lib/esm/jest-setup.js')]);
    // Inherited from the base preset.
    expect(native.setupFiles.length).toBeGreaterThan(0);
    expect(native.transform).toBeDefined();
  });

  it('web: jsdom, react-native-web, .web files first, the resolver and the web setup module', () => {
    expect(web.testEnvironment).toBe('jsdom');
    expect(web.moduleNameMapper['^react-native$']).toBe('react-native-web');
    expect(web.moduleFileExtensions.indexOf('web.tsx')).toBeLessThan(web.moduleFileExtensions.indexOf('tsx'));
    expect(web.resolver).toBe(path.join(root, 'jest-resolver.cjs'));
    expect(web.setupFilesAfterEnv).toEqual([path.join(root, 'lib/esm/jest-setup-web.js')]);
  });

  it.each([
    ['native', native],
    ['web', web],
  ])('%s: transforms plocks, React Native and Expo packages, and nothing else', (_name, preset) => {
    const transformed = [
      'node_modules/@plocks/ui/lib/esm/index.js',
      'node_modules/@plocks/test-utils/lib/esm/native/index.js',
      'node_modules/react-native/index.js',
      'node_modules/react-native-reanimated/lib/module/index.js',
      'node_modules/react-native-web/dist/index.js',
      'node_modules/@react-native/js-polyfills/error-guard.js',
      'node_modules/expo-haptics/build/Haptics.js',
      'node_modules/@expo/vector-icons/build/Icons.js',
      'node_modules/@tabler/icons-react-native/dist/esm/icons/IconX.mjs',
      'node_modules/@shopify/flash-list/dist/index.js',
      'node_modules/.pnpm/@plocks+ui@0.5.0/node_modules/@plocks/ui/lib/esm/index.js',
    ];
    transformed.forEach((file) => expect([file, ignored(preset, file)]).toEqual([file, false]));
    ['node_modules/lodash/index.js', 'node_modules/react/index.js', 'node_modules/@testing-library/dom/dist/index.js'].forEach(
      (file) => expect([file, ignored(preset, file)]).toEqual([file, true])
    );
  });

  it('every preset file and export target is published', () => {
    expect(pkg.files).toEqual(expect.arrayContaining(['lib', 'web', 'jest-preset.cjs', 'jest-resolver.cjs']));
    expect(pkg.exports['./jest-preset'].default).toBe('./jest-preset.cjs');
    expect(pkg.exports['./web/jest-preset'].default).toBe('./web/jest-preset.cjs');
    expect(pkg.exports['./jest-resolver'].default).toBe('./jest-resolver.cjs');
  });
});

describe('jest resolver', () => {
  const options = (conditions: string[]) => ({
    conditions,
    defaultResolver: jest.fn((request: string, resolved: { conditions: string[] }) => `${request}?${resolved.conditions.join(',')}`),
  });

  it('resolves @plocks packages with the import condition, without require', () => {
    expect(resolver('@plocks/ui', options(['browser', 'require', 'default']))).toBe('@plocks/ui?import,browser,default');
    expect(resolver('@plocks/charts/LineChart', options(['require']))).toBe('@plocks/charts/LineChart?import');
  });

  it('leaves every other request alone', () => {
    expect(resolver('react', options(['browser', 'require', 'default']))).toBe('react?browser,require,default');
    expect(resolver('./local', options(['require']))).toBe('./local?require');
  });

  it('falls back to the default conditions when the import condition does not resolve', () => {
    const opts = options(['require']);
    opts.defaultResolver.mockImplementationOnce(() => {
      throw new Error('not exported');
    });
    expect(resolver('@plocks/other', opts)).toBe('@plocks/other?require');
  });
});
