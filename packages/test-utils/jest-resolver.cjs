/**
 * Jest resolver for web DOM tests; `@plocks/test-utils/web` (the preset) sets
 * it. To use it with your own config: `resolver: '@plocks/test-utils/jest-resolver'`.
 *
 * The @plocks packages are ES modules only: their `exports` offer the
 * `react-native` and `import` conditions and refuse `require`. React Native's
 * Jest environment asks for `react-native`, so native tests resolve them. A
 * jsdom environment asks for `browser` and `require`, and Jest 29 then reports
 * "Cannot find module '@plocks/ui'". This resolves @plocks packages with the
 * `import` condition instead; Jest still transforms them like any other file.
 * Every other request goes to Jest's default resolver untouched.
 */
module.exports = (request, options) => {
  if (request.startsWith('@plocks/')) {
    const conditions = ['import', ...(options.conditions || []).filter((name) => name !== 'require')];
    try {
      return options.defaultResolver(request, { ...options, conditions });
    } catch {
      // Fall through: let the default conditions produce the error (or the result).
    }
  }
  return options.defaultResolver(request, options);
};
