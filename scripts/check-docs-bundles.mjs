import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
const root = fileURLToPath(new URL('../apps/docs/', import.meta.url));
const assets = `${root}dist/_expo/static/js/web/`;
const files = readdirSync(assets);
// A second global import of page data silently hoists every JSON file into
// Metro's common bundle. Require the data to remain in its owning route chunk.
for (const name of ['Button', 'DataTable', 'LineChart']) {
  const chunk = files.find(file => file.startsWith(`${name}-`) && file.endsWith('.js'));
  assert(chunk, `${name}: missing route chunk`);
  const compact = JSON.stringify(JSON.parse(readFileSync(`${root}data/generated/pages/${name}.json`, 'utf8')));
  assert(statSync(assets + chunk).size > Buffer.byteLength(compact) * 0.75, `${name}: page data was hoisted into a shared bundle`);
}
const html = readFileSync(`${root}dist/index.html`, 'utf8');
const initial = [...new Set([...html.matchAll(/(?:src|href)="\/?(_expo\/static\/js\/web\/[^"?]+\.js)"/g)].map(match => match[1]))];
assert(initial.length > 0, 'No initial JavaScript found');
const source = initial.map(file => readFileSync(`${root}dist/${file}`));
const bytes = source.reduce((sum, file) => sum + file.length, 0);
assert(bytes < 7500000, `Initial docs JavaScript exceeds the 7.5 MB raw budget: ${bytes}`);
console.log(`Docs: ${files.length} chunks; initial JavaScript ${bytes} raw bytes / ${source.reduce((sum, file) => sum + gzipSync(file).length, 0)} gzip bytes.`);
