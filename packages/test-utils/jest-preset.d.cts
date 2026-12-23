/**
 * The native Jest preset: `preset: '@plocks/test-utils'`. The project's React
 * Native preset (jest-expo's, or React Native's own) plus the plocks setup
 * module (`setupFilesAfterEnv`) and a `transformIgnorePatterns` allowlist for
 * the @plocks packages. A plain Jest config object.
 */
declare const preset: Readonly<Record<string, unknown>>;
export = preset;
