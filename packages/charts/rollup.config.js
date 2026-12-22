import typescript from '@rollup/plugin-typescript';
import resolve from '@rollup/plugin-node-resolve';
import commonjs from '@rollup/plugin-commonjs';
import json from '@rollup/plugin-json';
import peerDepsExternal from 'rollup-plugin-peer-deps-external';
import { readFileSync, readdirSync, existsSync } from 'fs';

const pkg = JSON.parse(readFileSync('./package.json', 'utf8'));

const external = [
  ...Object.keys(pkg.peerDependencies || {}),
  ...Object.keys(pkg.dependencies || {}),
  'react/jsx-runtime',
  'react/jsx-dev-runtime',
  'react-native-reanimated', // ensure not parsed
];

const commonConfig = {
  input: ['src/index.ts', ...readdirSync('src/components').map(name => `src/components/${name}/index.ts`).filter(existsSync)],
  external,
  plugins: [
    peerDepsExternal(),
    resolve({
      preferBuiltins: false,
      browser: true,
      // Preserve the platform-neutral source graph for the consumer's bundler.
      extensions: ['.tsx', '.ts', '.js', '.json'],
    }),
    commonjs({
      include: ['node_modules/**'],
    }),
    json(),
  ],
};

export default [
  {
    ...commonConfig,
    output: { dir: './lib/esm', format: 'esm', preserveModules: true, preserveModulesRoot: 'src', sourcemap: false },
    plugins: [
      ...commonConfig.plugins,
      typescript({
        tsconfig: './tsconfig.esm.json',
        declaration: false,
        declarationMap: false,
        jsx: 'react-jsx',
        outDir: './lib/esm',
        rootDir: './src',
      }),
    ],
  },
];
