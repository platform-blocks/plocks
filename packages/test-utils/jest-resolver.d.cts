interface ResolverOptions {
  conditions?: string[];
  defaultResolver: (request: string, options: ResolverOptions) => string;
  [option: string]: unknown;
}

/**
 * A Jest resolver that resolves the ES-module-only @plocks packages with the
 * `import` condition, for jsdom projects: `resolver: '@plocks/test-utils/jest-resolver'`.
 */
declare function resolver(request: string, options: ResolverOptions): string;
export = resolver;
