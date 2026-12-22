import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../', import.meta.url));
const read = file => readFileSync(`${root}${file}`, 'utf8');
const loader = read('apps/docs/utils/demosLoader.ts');
for (const legacy of ['components-props.json', 'components-markdown.json', 'component-markdown.json', 'demo-code-map.json', "require('../data/generated/demos.json')"]) {
  assert(!loader.includes(legacy), `Global docs loader must not import ${legacy}`);
}
const navigation = read('apps/docs/data/generated/demos-navigation.json');
assert(Buffer.byteLength(navigation) < 180000, 'Navigation metadata exceeds 180KB');
const pages = readdirSync(`${root}apps/docs/data/generated/pages`);
for (const page of pages) {
  const data = JSON.parse(read(`apps/docs/data/generated/pages/${page}`));
  assert(Array.isArray(data.props) && Array.isArray(data.demos), `${page}: missing page data`);
  assert(data.demos.every(demo => typeof demo.code === 'string' || demo.files?.length > 0), `${page}: source code missing`);
}
console.log(`Docs data: ${pages.length} isolated pages; navigation ${Buffer.byteLength(navigation)} bytes.`);
