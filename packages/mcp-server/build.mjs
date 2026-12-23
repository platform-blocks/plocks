/**
 * Builds the package into dist/:
 *
 *   dist/index.js   the server and everything it imports (the MCP SDK, zod),
 *                   bundled so `npx -y @plocks/mcp-server` installs nothing
 *   dist/data.json  the docs snapshot the server reads at runtime
 *
 * The snapshot is read from the docs generators' output under apps/docs
 * (src/build-snapshot.mjs lists the files). That output is gitignored, so when
 * it is missing, or the llms pages are older than the demo data, this runs
 * `npm run demos:generate` / `npm run llms:generate` at the repo root first.
 *
 *   --docs <dir>     read another docs app (the tests pass a fixture)
 *   --out <dir>      write somewhere other than dist/
 *   --no-generate    fail instead of running the docs generators
 *
 * Bundled libraries keep their license notices in dist/THIRD_PARTY_LICENSES.md.
 */
import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { buildSnapshot, missingInputs, validateSnapshot } from './src/build-snapshot.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, '../..');
const defaultDocsDir = join(repoRoot, 'apps/docs');

const argv = process.argv.slice(2);
const option = (name) => (argv.includes(name) ? argv[argv.indexOf(name) + 1] : undefined);
const docsDir = resolve(option('--docs') ?? defaultDocsDir);
const outDir = resolve(option('--out') ?? join(here, 'dist'));
const mayGenerate = !argv.includes('--no-generate') && docsDir === defaultDocsDir;

const pkg = JSON.parse(readFileSync(join(here, 'package.json'), 'utf8'));

function generate(script) {
  console.log(`@plocks/mcp-server: docs data is missing or stale, running \`npm run ${script}\``);
  execFileSync('npm', ['run', script], { cwd: repoRoot, stdio: ['ignore', 'inherit', 'inherit'], shell: process.platform === 'win32' });
}

/** Regenerates what is missing; the llms pages are also rebuilt when the demo data is newer than they are. */
function ensureDocsData() {
  const generated = (file) => missingInputs(docsDir).some((missing) => missing.startsWith(file));
  if (generated('data/generated')) {
    if (!mayGenerate) return;
    generate('demos:generate');
  }
  const mtime = (file) => statSync(join(docsDir, file)).mtimeMs;
  const stale = () => mtime('public/llms.txt') < mtime('data/generated/components-meta.json');
  if (generated('public/llms') || stale()) {
    if (!mayGenerate) {
      if (!generated('public/llms')) console.warn('@plocks/mcp-server: public/llms is older than the demo data; run `npm run llms:generate`.');
      return;
    }
    generate('llms:generate');
  }
}

/** The published packages the docs cover: every documented one, plus the base package. */
function readPackages() {
  const dir = join(repoRoot, 'packages');
  return readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(join(dir, entry.name, 'src/components')))
    .map((entry) => JSON.parse(readFileSync(join(dir, entry.name, 'package.json'), 'utf8')))
    .filter((manifest) => manifest.name && !manifest.private)
    .map((manifest) => ({ name: manifest.name, version: manifest.version }))
    .sort((a, b) => Number(b.name === '@plocks/ui') - Number(a.name === '@plocks/ui') || a.name.localeCompare(b.name));
}

ensureDocsData();
const missing = missingInputs(docsDir);
if (missing.length) {
  console.error(
    `@plocks/mcp-server: cannot build the docs snapshot, missing under ${docsDir}:\n  ${missing.join('\n  ')}\n` +
      'Run `npm run demos:generate && npm run llms:generate` at the repo root.'
  );
  process.exit(1);
}

const snapshot = buildSnapshot({ docsDir, packages: readPackages() });
const problems = validateSnapshot(snapshot);
if (problems.length) {
  console.error(`@plocks/mcp-server: the docs snapshot is not usable:\n  ${problems.slice(0, 20).join('\n  ')}`);
  process.exit(1);
}

rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });
const data = JSON.stringify(snapshot);
writeFileSync(join(outDir, 'data.json'), data);

const result = await build({
  absWorkingDir: here,
  entryPoints: ['src/index.ts'],
  outfile: join(outDir, 'index.js'),
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node18',
  minify: true,
  metafile: true,
  legalComments: 'none',
  define: { __VERSION__: JSON.stringify(pkg.version) },
  // Bundled CommonJS code calls require() for Node built-ins.
  banner: {
    js: "#!/usr/bin/env node\nimport { createRequire as __createRequire } from 'node:module';\nconst require = __createRequire(import.meta.url);",
  },
});
chmodSync(join(outDir, 'index.js'), 0o755);

/** The package.json directory that owns a bundled input file. */
function packageRootOf(file) {
  let dir = dirname(file);
  while (dir.includes('node_modules')) {
    if (existsSync(join(dir, 'package.json')) && !dir.endsWith('node_modules')) {
      const { name } = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
      if (name) return dir;
    }
    dir = dirname(dir);
  }
  return null;
}

const roots = new Set(
  Object.keys(result.metafile.inputs)
    .filter((input) => input.includes('node_modules/'))
    .map((input) => packageRootOf(resolve(here, input)))
    .filter(Boolean)
);
const notices = [...roots].sort().map((root) => {
  const { name, version, license } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
  const file = readdirSync(root).find((entry) => /^licen[sc]e/i.test(entry));
  const text = file ? readFileSync(join(root, file), 'utf8').trim() : `License: ${license}`;
  return `## ${name}@${version}\n\n${text}\n`;
});
writeFileSync(
  join(outDir, 'THIRD_PARTY_LICENSES.md'),
  `# Third-party licenses\n\n@plocks/mcp-server bundles the following packages.\n\n${notices.join('\n')}`
);

const kb = (bytes) => `${(bytes / 1024).toFixed(0)} KB`;
console.log(
  `@plocks/mcp-server ${pkg.version}: index.js (${kb(readFileSync(join(outDir, 'index.js')).length)}, ${roots.size} bundled packages), ` +
    `data.json (${kb(Buffer.byteLength(data))}: ${snapshot.components.length} components, ${snapshot.hooks.length} hooks, ` +
    `${snapshot.demos.length} demos, ${snapshot.guides.length} guides, ${snapshot.props.length} unique props)`
);
