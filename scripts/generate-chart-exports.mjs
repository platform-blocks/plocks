import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../', import.meta.url));
const file = `${root}packages/charts/package.json`;
const pkg = JSON.parse(readFileSync(file, 'utf8'));
const barrel = readFileSync(`${root}packages/charts/src/index.ts`, 'utf8');
const names = [...barrel.matchAll(/export \{ (\w+) \} from '\.\/components\/\1';/g)].map(match => match[1]).sort();
const entry = (path) => ({ 'react-native': { types: `${path}.d.ts`, default: `${path}.js` }, import: { types: `${path}.d.ts`, default: `${path}.js` }, require: null, default: `${path}.js` });
pkg.exports = { '.': entry('./lib/esm/index'), './package.json': './package.json',
  ...Object.fromEntries(names.map(name => [`./${name}`, entry(`./lib/esm/components/${name}/index`)])),
  './ChartAccessibility': entry('./lib/esm/core/ChartAccessibility') };
const output = `${JSON.stringify(pkg, null, 2)}\n`;
if (process.argv.includes('--check')) {
  if (readFileSync(file, 'utf8') !== output) throw new Error('Chart exports are stale. Run npm run charts:exports.');
} else writeFileSync(file, output);
console.log(`Chart exports synchronized (${names.length} component subpaths).`);
