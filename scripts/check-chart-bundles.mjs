import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve, relative } from 'node:path';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../packages/charts/', import.meta.url));
const pkg = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'));
for (const [name, spec] of Object.entries(pkg.exports)) {
  if (typeof spec === 'string') continue;
  for (const condition of ['import', 'react-native']) {
    assert(existsSync(resolve(root, spec[condition].default)), `${name}: missing ${condition} JavaScript`);
    assert(existsSync(resolve(root, spec[condition].types)), `${name}: missing ${condition} declarations`);
  }
}
// Conservative dependency-graph budgets: before bundler tree-shaking, excluding peers.
// Each budget is measured gzip bytes of the concatenated reachable local modules.
const budgets = { SparklineChart: 55000, LineChart: 85000, BarChart: 75000 };
for (const [name, budget] of Object.entries(budgets)) {
  const modules = new Map();
  function visit(file) {
    if (modules.has(file)) return;
    const source = readFileSync(file, 'utf8'); modules.set(file, source);
    for (const match of source.matchAll(/(?:from\s*|import\s*\()\s*['"](\.[^'"]+)['"]/g)) {
      visit(resolve(dirname(file), match[1]));
    }
  }
  visit(resolve(root, pkg.exports[`./${name}`].import.default));
  const componentNames = [...new Set([...modules.keys()].map(file => relative(root, file).match(/components\/([^/]+)\//)?.[1]).filter(Boolean))];
  assert.deepEqual(componentNames.filter(component => component !== 'ChartBrush'), [name], `${name} must not pull another chart into its import graph`);
  const size = gzipSync([...modules.values()].join('\n')).byteLength;
  assert(size <= budget, `${name}: ${size} gzip bytes exceeds ${budget}; review the dependency graph`);
  console.log(`${name}: ${modules.size} modules, ${size} gzip bytes (budget ${budget})`);
}
