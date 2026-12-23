/**
 * Builds the docs snapshot from the docs generator's output.
 *
 * Inputs, all under the docs app (apps/docs):
 *   data/generated/components-meta.json, components-props.json, demos.json,
 *   demo-code-<Component>.json           from `npm run demos:generate`
 *   data/generated/hooks-meta.json, hooks.json, hook-code-<hook>.json
 *   public/llms.txt, public/llms/**      from `npm run llms:generate`
 *                                        (guides/, faq/, changelog/, and the
 *                                        component and hook pages)
 *
 * The JSON files carry the structured catalog. The llms pages add what only
 * they have: import lines, hook definitions, supporting types and the guides.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const SITE_URL = 'https://plocks.dev';

/** Files the snapshot cannot be built without, relative to the docs app. */
export const REQUIRED_INPUTS = [
  'data/generated/components-meta.json',
  'data/generated/components-props.json',
  'data/generated/demos.json',
  'data/generated/hooks-meta.json',
  'data/generated/hooks.json',
  'public/llms.txt',
  'public/llms/guides',
];

/** The required inputs that are missing from `docsDir`. */
export function missingInputs(docsDir) {
  return REQUIRED_INPUTS.filter((file) => !existsSync(join(docsDir, file)));
}

const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'));
const readText = (file) => (existsSync(file) ? readFileSync(file, 'utf8') : null);
const asList = (value) => (Array.isArray(value) ? value.filter((item) => typeof item === 'string' && item) : []);
const text = (value) => (typeof value === 'string' && value.trim() ? value.trim() : undefined);

/** A `- Key: value` line from an llms page's Metadata section. */
function metadataLine(markdown, key) {
  if (!markdown) return undefined;
  const match = markdown.match(new RegExp(`^- ${key}: (.+)$`, 'm'));
  return match ? match[1].trim() : undefined;
}

/** The body of a `## Heading` section, without the heading. */
function section(markdown, heading) {
  if (!markdown) return undefined;
  const start = markdown.indexOf(`\n## ${heading}\n`);
  if (start === -1) return undefined;
  const from = start + heading.length + 5;
  const end = markdown.indexOf('\n## ', from);
  const body = markdown.slice(from, end === -1 ? undefined : end).trim();
  return body || undefined;
}

const stripTicks = (value) => (value ? value.replace(/^`|`$/g, '') : value);
const packageOfImport = (line) => line?.match(/from '([^']+)'/)?.[1];

/** Demo sources by id, from the per-owner `<prefix>-code-<Owner>.json` files. */
function readCode(generatedDir, prefix) {
  const code = new Map();
  for (const file of readdirSync(generatedDir)) {
    if (!file.startsWith(`${prefix}-code-`) || !file.endsWith('.json')) continue;
    for (const [id, entry] of Object.entries(readJson(join(generatedDir, file)))) code.set(id, entry);
  }
  return code;
}

function toDemo(entry, kind, source) {
  const files = (source?.files ?? [])
    .filter((file) => file.name !== 'index.tsx' && typeof file.code === 'string')
    .map((file) => ({ name: file.name, code: file.code }));
  return {
    id: entry.id,
    kind,
    owner: entry.component,
    name: entry.demo,
    title: text(entry.title) ?? entry.demo,
    description: text(entry.description),
    tags: asList(entry.tags),
    code: source?.code ?? entry.code ?? '',
    files: files.length ? files : undefined,
    sourceUrl: text(source?.githubUrl ?? entry.githubUrl),
  };
}

function readGuides(docsDir) {
  const index = readText(join(docsDir, 'public/llms.txt')) ?? '';
  const summaries = new Map();
  for (const match of index.matchAll(/^- \[(.+?)\]\([^)]*\/llms\/(guides|faq|changelog)\/([\w.-]+)\.md\): (.+)$/gm)) {
    summaries.set(`${match[2]}/${match[3]}`, { title: match[1], summary: match[4].trim() });
  }

  const guides = [];

  // The library-wide conventions sit at the top of llms.txt, before the page index.
  const conventionsStart = index.indexOf('**Conventions**');
  const conventionsEnd = index.indexOf('\n## ', conventionsStart);
  if (conventionsStart !== -1) {
    guides.push({
      id: 'conventions',
      title: 'Conventions',
      summary: 'Library-wide rules for writing plocks code, and how to choose between similar components',
      body: `# plocks conventions\n\n${index.slice(conventionsStart, conventionsEnd === -1 ? undefined : conventionsEnd).trim()}\n`,
    });
  }

  const guidesDir = join(docsDir, 'public/llms/guides');
  const order = [...summaries.keys()];
  const rank = (key) => (order.indexOf(key) === -1 ? order.length : order.indexOf(key));
  const files = existsSync(guidesDir) ? readdirSync(guidesDir).filter((file) => file.endsWith('.md')) : [];
  files.sort((a, b) => rank(`guides/${a.slice(0, -3)}`) - rank(`guides/${b.slice(0, -3)}`) || a.localeCompare(b));
  for (const file of files) {
    const id = file.slice(0, -3);
    const body = readFileSync(join(guidesDir, file), 'utf8');
    const known = summaries.get(`guides/${id}`);
    guides.push({
      id,
      title: known?.title ?? body.match(/^# (.+)$/m)?.[1] ?? id,
      summary: known?.summary ?? '',
      body,
    });
  }

  // The FAQ pages are a few lines each, so they ship as one guide.
  const faqDir = join(docsDir, 'public/llms/faq');
  const faqFiles = existsSync(faqDir) ? readdirSync(faqDir).filter((file) => file.endsWith('.md')) : [];
  faqFiles.sort((a, b) => rank(`faq/${a.slice(0, -3)}`) - rank(`faq/${b.slice(0, -3)}`) || a.localeCompare(b));
  if (faqFiles.length) {
    const answers = faqFiles.map((file) =>
      readFileSync(join(faqDir, file), 'utf8')
        .replace(/^# /m, '## ')
        .replace(/^Docs: .+$/m, '')
        .trim()
    );
    guides.push({
      id: 'faq',
      title: 'FAQ',
      summary: 'Short answers: what plocks is, Expo and React Native Web support, theming, fonts, reporting bugs',
      body: `# plocks FAQ\n\n${answers.join('\n\n')}\n`,
    });
  }

  // Release notes, newest first, one guide per release.
  const changelogDir = join(docsDir, 'public/llms/changelog');
  const releases = existsSync(changelogDir) ? readdirSync(changelogDir).filter((file) => file.endsWith('.md')) : [];
  releases.sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));
  for (const file of releases) {
    const version = file.slice(0, -3);
    const body = readFileSync(join(changelogDir, file), 'utf8');
    const known = summaries.get(`changelog/${version}`);
    guides.push({
      id: `changelog-${version}`,
      title: known?.title ?? `Changelog: ${version}`,
      summary: known?.summary ?? '',
      body,
    });
  }
  return guides;
}

/**
 * @param {{ docsDir: string, packages?: { name: string, version: string }[] }} options
 * @returns {import('./types').Snapshot}
 */
export function buildSnapshot({ docsDir, packages = [] }) {
  const missing = missingInputs(docsDir);
  if (missing.length) {
    throw new Error(`Missing docs data under ${docsDir}:\n  ${missing.join('\n  ')}`);
  }
  const generatedDir = join(docsDir, 'data/generated');
  const llmsDir = join(docsDir, 'public/llms');

  const componentsMeta = readJson(join(generatedDir, 'components-meta.json'));
  const componentsProps = readJson(join(generatedDir, 'components-props.json'));
  const demoIndex = readJson(join(generatedDir, 'demos.json')).demos ?? [];
  const hooksMeta = readJson(join(generatedDir, 'hooks-meta.json'));
  const hookDemoIndex = readJson(join(generatedDir, 'hooks.json')).hooks ?? [];
  const demoCode = readCode(generatedDir, 'demo');
  const hookCode = readCode(generatedDir, 'hook');

  const demos = [];
  const demosByOwner = new Map();
  const addDemos = (entries, kind, code) => {
    for (const entry of entries) {
      if (entry.hidden === true || !entry.id || !entry.component) continue;
      const demo = toDemo(entry, kind, code.get(entry.id));
      if (!demo.code) continue;
      demos.push(demo);
      const key = `${kind}:${demo.owner}`;
      demosByOwner.set(key, [...(demosByOwner.get(key) ?? []), demo.id]);
    }
  };
  addDemos(demoIndex, 'component', demoCode);
  addDemos(hookDemoIndex, 'hook', hookCode);

  // Shared props (spacing, sizing, field props, ...) repeat on most components.
  const props = [];
  const propIndex = new Map();
  const internProp = (prop) => {
    const compact = {
      name: prop.name,
      type: prop.type ?? 'unknown',
      required: prop.required === true ? true : undefined,
      description: text(prop.description),
      defaultValue: text(prop.defaultValue),
      values: text(prop.values),
      from: text(prop.from),
    };
    const key = JSON.stringify(compact);
    if (!propIndex.has(key)) {
      propIndex.set(key, props.length);
      props.push(compact);
    }
    return propIndex.get(key);
  };

  const components = Object.keys(componentsMeta)
    .sort((a, b) => a.localeCompare(b))
    .filter((name) => componentsMeta[name].hidden !== true)
    .map((name) => {
      const meta = componentsMeta[name];
      const page = readText(join(llmsDir, 'components', `${name}.md`));
      const pkg = meta.packageName ?? '@plocks/ui';
      const importLine = stripTicks(metadataLine(page, 'Import')) ?? `import { ${name} } from '${pkg}';`;
      const accessibility = [meta.accessibility, meta.a11yRoles, meta.a11yKeyboard].map(text).filter(Boolean).join(' ');
      return {
        name,
        title: text(meta.title) && meta.title !== name ? meta.title : undefined,
        description: text(meta.description) ?? text(meta.summary) ?? text(meta.tagline) ?? '',
        package: pkg,
        importLine,
        category: text(meta.category) ?? 'other',
        since: text(meta.since),
        status: text(meta.status),
        tags: asList(meta.tags),
        subcomponents: [...new Set(asList(meta.subcomponents))],
        hooks: (Array.isArray(meta.hooks) ? meta.hooks : [])
          .filter((hook) => hook && typeof hook.name === 'string')
          .map((hook) => ({ name: hook.name, signature: text(hook.signature), summary: text(hook.summary) })),
        accessibility: accessibility || undefined,
        props: (componentsProps[name] ?? []).filter((prop) => prop.internal !== true && prop.name).map(internProp),
        types: section(page, 'Types'),
        docsUrl: metadataLine(page, 'Docs') ?? `${SITE_URL}/components/${name}`,
        sourceUrl: metadataLine(page, 'Source'),
        demos: demosByOwner.get(`component:${name}`) ?? [],
      };
    });

  const hooks = Object.keys(hooksMeta)
    .sort((a, b) => a.localeCompare(b))
    .filter((name) => hooksMeta[name].hidden !== true)
    .map((name) => {
      const meta = hooksMeta[name];
      const page = readText(join(llmsDir, 'hooks', `${name}.md`));
      const importLine = stripTicks(metadataLine(page, 'Import')) ?? `import { ${name} } from '@plocks/ui';`;
      return {
        name,
        description: text(meta.description) ?? '',
        package: packageOfImport(importLine) ?? '@plocks/ui',
        importLine,
        category: text(meta.category) ?? 'other',
        since: text(meta.since),
        status: text(meta.status),
        tags: asList(meta.tags),
        definition: section(page, 'Definition'),
        docsUrl: metadataLine(page, 'Docs') ?? `${SITE_URL}/hooks/${name}`,
        sourceUrl: metadataLine(page, 'Source'),
        demos: demosByOwner.get(`hook:${name}`) ?? [],
      };
    });

  return { schema: 1, packages, props, components, hooks, demos, guides: readGuides(docsDir) };
}

/** Problems that would make the snapshot useless or self-inconsistent. */
export function validateSnapshot(snapshot) {
  const problems = [];
  if (!snapshot.components.length) problems.push('no components');
  if (!snapshot.hooks.length) problems.push('no hooks');
  if (!snapshot.demos.length) problems.push('no demos');
  if (!snapshot.guides.length) problems.push('no guides');
  const ids = new Set(snapshot.demos.map((demo) => demo.id));
  if (ids.size !== snapshot.demos.length) problems.push('duplicate demo ids');
  for (const owner of [...snapshot.components, ...snapshot.hooks]) {
    for (const id of owner.demos) if (!ids.has(id)) problems.push(`${owner.name} lists unknown demo ${id}`);
  }
  for (const component of snapshot.components) {
    for (const index of component.props) {
      if (!snapshot.props[index]) problems.push(`${component.name} points at a missing prop`);
    }
  }
  return problems;
}
