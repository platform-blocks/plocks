import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { componentRoute } from '../apps/docs/utils/componentRoute.ts';
import { publicPath } from '../apps/docs/config/publicPaths.ts';

const root = fileURLToPath(new URL('../', import.meta.url));
const check = process.argv.includes('--check');
const read = path => JSON.parse(readFileSync(path, 'utf8'));
const generated = join(root, 'apps/docs/data/generated');
const components = read(join(generated, 'components-meta.json'));
const hooks = read(join(generated, 'hooks-meta.json'));
const chartNames = [...readFileSync(join(root, 'packages/charts/src/index.ts'), 'utf8').matchAll(/export \{ (\w+Chart) \} from '\.\/components\//g)].map(m => m[1]).sort();
const catalog = { version: read(join(root, 'package.json')).version, componentCount: Object.keys(components).length,
  uiComponentCount: Object.values(components).filter(meta => meta.packageName === '@plocks/ui').length,
  chartEntryCount: Object.values(components).filter(meta => meta.packageName === '@plocks/charts').length,
  chartTypeCount: chartNames.length, hookCount: Object.keys(hooks).length, charts: chartNames,
  packages: Object.fromEntries(readdirSync(join(root, 'packages')).map(name => { const p = read(join(root, 'packages', name, 'package.json')); return [p.name, p.version]; })) };
const changes = [];
function reconcile(path, content) {
  if (existsSync(path) && readFileSync(path, 'utf8') === content) return;
  changes.push(path);
  if (!check) { mkdirSync(resolve(path, '..'), { recursive: true }); writeFileSync(path, content); }
}
reconcile(join(root, 'apps/docs/config/catalog.json'), `${JSON.stringify(catalog, null, 2)}\n`);
const files = ['README.md', ...readdirSync(join(root, 'packages')).map(pkg => `packages/${pkg}/README.md`), 'apps/docs/config/contribute.ts', 'apps/docs/config/extensions.ts'].map(name => join(root, name));
const skills = resolve(process.env.PLOCKS_SKILLS_DIR ?? join(root, '../skills'));
if (!existsSync(join(skills, 'skills'))) throw new Error('The skills checkout is required for catalog verification. Set PLOCKS_SKILLS_DIR.');
function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap(e => e.name.startsWith('.') || e.name === 'node_modules' ? [] : e.isDirectory() ? walk(join(dir, e.name)) : /\.md$/.test(e.name) ? [join(dir, e.name)] : []);
}
files.push(...walk(skills));
// The Claude Code plugin version follows the library, so installed copies update with each release.
const pluginManifest = join(skills, '.claude-plugin/plugin.json');
if (existsSync(pluginManifest)) {
  reconcile(pluginManifest, `${JSON.stringify({ ...read(pluginManifest), version: catalog.version }, null, 2)}\n`);
}
const componentSections = new Set(['/components', ...Object.values(components).map(meta => '/' + meta.packageName.slice('@plocks/'.length))]);
for (const file of files) {
  const text = readFileSync(file, 'utf8');
  const links = text.replace(/https:\/\/plocks\.dev(\/[a-z-]+)(\/([A-Z][A-Za-z0-9]+))?(?=[)#`"\s]|$)/g,
    (url, section, detail, name) => {
      if (name && components[name] && componentSections.has(section)) return 'https://plocks.dev' + componentRoute(name);
      return detail ? url : 'https://plocks.dev' + publicPath(section);
    });
  reconcile(file, links.replace(/\b\d+(\s+(?:data visualization\s+)?chart\s+(?:types|components))\b/g, `${catalog.chartTypeCount}$1`).replace(/\b\d+(\s+documented\s+hooks)\b/g, `${catalog.hookCount}$1`));
}
if (check && changes.length) throw new Error(`Catalog drift; run npm run catalog:sync:\n${changes.join('\n')}`);
console.log(`Catalog: ${catalog.componentCount} entries, ${catalog.chartTypeCount} charts, ${catalog.hookCount} hooks; ${changes.length} files ${check ? 'checked' : 'updated'}.`);
