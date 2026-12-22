import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../', import.meta.url));
const version = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).version;
const templates = resolve(process.env.PLOCKS_TEMPLATES_DIR ?? join(root, '../templates'));
if (!existsSync(templates)) throw new Error(`Missing templates checkout: ${templates}`);
const changed = [];
for (const name of readdirSync(templates)) {
  for (const suffix of ['package.json', 'example/package.json', 'package/package.json']) {
    const path = join(templates, name, suffix);
    if (!existsSync(path)) continue;
    const pkg = JSON.parse(readFileSync(path, 'utf8'));
    for (const group of ['dependencies', 'devDependencies', 'peerDependencies']) {
      for (const key of Object.keys(pkg[group] ?? {})) {
        if (key.startsWith('@plocks/') && pkg[group][key] !== `^${version}`) {
          pkg[group][key] = `^${version}`;
          changed.push(`${name}/${suffix}: ${key}`);
        }
      }
    }
    if (!process.argv.includes('--check')) writeFileSync(path, `${JSON.stringify(pkg, null, 2)}\n`);
  }
}
if (process.argv.includes('--check') && changed.length) throw new Error(`Stale starters:\n${changed.join('\n')}`);
console.log(`Starters target ${version}; ${changed.length} dependency changes.`);
