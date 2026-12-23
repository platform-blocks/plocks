/**
 * The tools, as pure functions of a catalog. Each returns Markdown sized for a
 * model's context: lists are capped, long descriptions are clipped, and an
 * unknown name answers with the closest matches instead of a bare error.
 */
import { z } from 'zod';

import type { Catalog, SearchType } from './catalog';
import type { SnapshotComponent, SnapshotDemo, SnapshotHook, SnapshotProp } from './types';

export interface ToolResult {
  text: string;
  isError?: boolean;
}

export interface ToolDefinition {
  name: string;
  title: string;
  description: string;
  inputSchema: z.ZodRawShape;
  // Arguments are validated against inputSchema by the server before this runs.
  handler: (catalog: Catalog, args: any) => ToolResult;
}

const LIST_DESCRIPTION_CHARS = 110;
const PROP_DESCRIPTION_CHARS = 280;
const DEMO_DESCRIPTION_CHARS = 140;
const TYPES_CHARS = 6000;
const SEARCH_DEFAULT_LIMIT = 10;
const SEARCH_MAX_LIMIT = 25;

const fail = (text: string): ToolResult => ({ text, isError: true });

export function clip(text: string, max: number): string {
  const flat = text.replace(/\s+/g, ' ').trim();
  if (flat.length <= max) return flat;
  const cut = flat.slice(0, max - 1);
  // Back up to the last whole word, unless the cut already fell between two.
  const space = flat[max - 1] === ' ' ? -1 : cut.lastIndexOf(' ');
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).replace(/[\s,;:.]+$/, '')}…`;
}

const didYouMean = (suggestions: string[]) =>
  suggestions.length ? ` Did you mean: ${suggestions.map((name) => `\`${name}\``).join(', ')}?` : '';

const shortPackage = (name: string) => name.replace(/^@plocks\//, '');

function groupBy<T>(items: T[], keyOf: (item: T) => string): [string, T[]][] {
  const groups = new Map<string, T[]>();
  for (const item of items) groups.set(keyOf(item), [...(groups.get(keyOf(item)) ?? []), item]);
  return [...groups.entries()];
}

// ---------------------------------------------------------------------------
// list_components
// ---------------------------------------------------------------------------

export function listComponents(catalog: Catalog, args: { package?: string; category?: string } = {}): ToolResult {
  const { snapshot } = catalog;
  let components = snapshot.components;
  const filters: string[] = [];

  if (args.package) {
    const pkg = catalog.packageName(args.package);
    const known = [...new Set(snapshot.components.map((component) => component.package))];
    if (!pkg || !known.includes(pkg)) {
      return fail(
        `No package \`${args.package}\` with documented components.${didYouMean(catalog.suggest(shortPackage(args.package), known.map(shortPackage)))} Packages: ${known.map(shortPackage).join(', ')}.`
      );
    }
    components = components.filter((component) => component.package === pkg);
    filters.push(pkg);
  }
  if (args.category) {
    const categories = catalog.componentCategories();
    const category = categories.find((name) => name === args.category!.trim().toLowerCase());
    if (!category) {
      return fail(`No component category \`${args.category}\`.${didYouMean(catalog.suggest(args.category, categories))} Categories: ${categories.join(', ')}.`);
    }
    components = components.filter((component) => component.category === category);
    filters.push(`category ${category}`);
  }

  if (!components.length) return { text: `No components match ${filters.join(' and ')}.` };

  if (!filters.length) {
    const lines = groupBy(components, (component) => component.package).map(
      ([pkg, group]) => `**${pkg}** (${group.length}): ${group.map((component) => component.name).join(', ')}`
    );
    return {
      text: [
        `# plocks components (${components.length})`,
        '',
        ...lines.flatMap((line) => [line, '']),
        `Categories: ${catalog.componentCategories().join(', ')}.`,
        'Pass `package` or `category` for one-line descriptions, `get_component` for props and demos, `search_docs` to find one by what it does.',
      ].join('\n'),
    };
  }

  const lines = components.map((component) => {
    const where = args.package ? component.category : args.category ? shortPackage(component.package) : '';
    return `- \`${component.name}\`${where ? ` (${where})` : ''} — ${clip(component.description, LIST_DESCRIPTION_CHARS)}`;
  });
  return { text: [`# plocks components: ${filters.join(', ')} (${components.length})`, '', ...lines].join('\n') };
}

// ---------------------------------------------------------------------------
// list_hooks
// ---------------------------------------------------------------------------

export function listHooks(catalog: Catalog, args: { category?: string } = {}): ToolResult {
  const { snapshot } = catalog;
  if (args.category) {
    const categories = catalog.hookCategories();
    const category = categories.find((name) => name === args.category!.trim().toLowerCase());
    if (!category) {
      return fail(`No hook category \`${args.category}\`.${didYouMean(catalog.suggest(args.category, categories))} Categories: ${categories.join(', ')}.`);
    }
    const hooks = snapshot.hooks.filter((hook) => hook.category === category);
    return {
      text: [
        `# plocks hooks: ${category} (${hooks.length})`,
        '',
        ...hooks.map((hook) => `- \`${hook.name}\` — ${clip(hook.description, LIST_DESCRIPTION_CHARS)}`),
      ].join('\n'),
    };
  }

  const lines = groupBy(snapshot.hooks, (hook) => hook.category)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([category, hooks]) => `**${category}** (${hooks.length}): ${hooks.map((hook) => hook.name).join(', ')}`);
  const attached = snapshot.components.flatMap((component) =>
    component.hooks.filter((hook) => !catalog.hook(hook.name)).map((hook) => `${hook.name} (${component.name})`)
  );
  return {
    text: [
      `# plocks hooks (${snapshot.hooks.length})`,
      '',
      ...lines.flatMap((line) => [line, '']),
      ...(attached.length ? [`Documented with their component (${attached.length}): ${attached.join(', ')}`, ''] : []),
      'Pass `category` for one-line descriptions, `get_hook` for the signature and demos.',
    ].join('\n'),
  };
}

// ---------------------------------------------------------------------------
// get_component
// ---------------------------------------------------------------------------

function propLine(prop: SnapshotProp, full: boolean): string {
  const type = prop.values && prop.values !== prop.type ? `${prop.type} (${prop.values})` : prop.type;
  const description = prop.description ? ` — ${full ? prop.description.replace(/\s+/g, ' ').trim() : clip(prop.description, PROP_DESCRIPTION_CHARS)}` : '';
  return `- \`${prop.name}\`${prop.required ? ' (required)' : ''}: ${full ? type : clip(type, 200)}${prop.defaultValue ? ` = ${prop.defaultValue}` : ''}${description}`;
}

function demoLines(demos: SnapshotDemo[]): string[] {
  return demos.map(
    (demo) => `- \`${demo.id}\` — ${demo.title}${demo.description ? `: ${clip(demo.description, DEMO_DESCRIPTION_CHARS)}` : ''}`
  );
}

function versionSuffix(catalog: Catalog, pkg: string): string {
  const version = catalog.version(pkg);
  return version ? ` (${version})` : '';
}

function componentNames(catalog: Catalog): string[] {
  return catalog.snapshot.components.flatMap((component) => [component.name, ...component.subcomponents]);
}

function hookNames(catalog: Catalog): string[] {
  return [
    ...catalog.snapshot.hooks.map((hook) => hook.name),
    ...catalog.snapshot.components.flatMap((component) => component.hooks.map((hook) => hook.name)),
  ];
}

export function getComponent(
  catalog: Catalog,
  args: { name: string; include_inherited?: boolean; prop?: string }
): ToolResult {
  let component = catalog.component(args.name);
  let note = '';
  if (!component) {
    const alias = catalog.alias(args.name);
    if (alias) {
      component = alias.component;
      note = alias.hook
        ? `\`${alias.hook.name}\` is a hook documented with \`${component.name}\`.`
        : `\`${component.subcomponents.find((name) => name.toLowerCase() === args.name.trim().toLowerCase()) ?? args.name}\` is part of \`${component.name}\`; this is that page.`;
    }
  }
  if (!component) {
    if (catalog.hook(args.name)) return fail(`\`${args.name}\` is a hook, not a component. Use \`get_hook\`.`);
    return fail(
      `No component named \`${args.name}\`.${didYouMean(catalog.suggest(args.name, componentNames(catalog)))} Use \`search_docs\` to find one by what it does, or \`list_components\` for the catalog.`
    );
  }

  const props = catalog.propsOf(component);

  if (args.prop) {
    const wanted = args.prop.trim().toLowerCase();
    const matches = props.filter((prop) => prop.name.toLowerCase() === wanted);
    if (!matches.length) {
      return fail(
        `\`${component.name}\` has no prop \`${args.prop}\`.${didYouMean(catalog.suggest(args.prop, props.map((prop) => prop.name)))}`
      );
    }
    return {
      text: [
        `# ${component.name} · \`${matches[0].name}\``,
        '',
        ...matches.map((prop) => `${propLine(prop, true)}${prop.from ? ` (from ${prop.from})` : ''}`),
      ].join('\n'),
    };
  }

  const shown = props.filter((prop) => !prop.from || !catalog.isSharedGroup(prop.from) || args.include_inherited);
  const collapsed = groupBy(
    props.filter((prop) => !shown.includes(prop)),
    (prop) => prop.from!
  );

  const out: string[] = [`# ${component.name}`, ''];
  if (note) out.push(note, '');
  if (component.description) out.push(component.description, '');
  out.push(`- Package: \`${component.package}\`${versionSuffix(catalog, component.package)}`);
  out.push(`- Import: \`${component.importLine}\``);
  if (component.package !== '@plocks/ui') out.push(`- Install: \`npm install ${component.package}\` alongside \`@plocks/ui\``);
  out.push(
    `- Category: ${component.category}${component.since ? ` · Since: ${component.since}` : ''}${component.status ? ` · Status: ${component.status}` : ''}`
  );
  if (component.tags.length) out.push(`- Tags: ${component.tags.join(', ')}`);
  if (component.subcomponents.length) out.push(`- Also exported: ${component.subcomponents.map((name) => `\`${name}\``).join(', ')}`);
  out.push(`- Docs: ${component.docsUrl}`);

  out.push('', `## Props (${props.length})`, '');
  if (!props.length) out.push('No documented props.');
  out.push(...shown.map((prop) => `${propLine(prop, false)}${prop.from && args.include_inherited ? ` (from ${prop.from})` : ''}`));
  if (collapsed.length) {
    out.push('', 'Shared props, by the interface they come from (`include_inherited: true` lists them in full, `prop` shows one):');
    out.push(...collapsed.map(([group, members]) => `- ${group}: ${members.map((prop) => `\`${prop.name}\``).join(' ')}`));
  }

  if (component.hooks.length) {
    out.push('', '## Hooks', '');
    out.push(
      ...component.hooks.map(
        (hook) => `- \`${hook.signature ?? hook.name}\`${hook.summary ? ` — ${clip(hook.summary, PROP_DESCRIPTION_CHARS)}` : ''}`
      )
    );
  }
  if (component.accessibility) out.push('', '## Accessibility', '', component.accessibility);
  if (component.types) {
    out.push('', '## Types', '');
    out.push(
      component.types.length > TYPES_CHARS
        ? `${component.types.slice(0, TYPES_CHARS)}\n// … truncated; the full declarations are at ${component.docsUrl}\n\`\`\``
        : component.types
    );
  }

  const demos = catalog.demosOf(component.name);
  if (demos.length) out.push('', `## Demos (${demos.length}) — fetch the source with \`get_demo\``, '', ...demoLines(demos));
  return { text: out.join('\n') };
}

// ---------------------------------------------------------------------------
// get_hook
// ---------------------------------------------------------------------------

function hookPage(catalog: Catalog, hook: SnapshotHook): string {
  const out: string[] = [`# ${hook.name}`, ''];
  if (hook.description) out.push(hook.description, '');
  out.push(`- Package: \`${hook.package}\`${versionSuffix(catalog, hook.package)}`);
  out.push(`- Import: \`${hook.importLine}\``);
  out.push(`- Category: ${hook.category}${hook.since ? ` · Since: ${hook.since}` : ''}${hook.status ? ` · Status: ${hook.status}` : ''}`);
  if (hook.tags.length) out.push(`- Tags: ${hook.tags.join(', ')}`);
  out.push(`- Docs: ${hook.docsUrl}`);
  if (hook.definition) out.push('', '## Definition', '', hook.definition);
  const demos = catalog.demosOf(hook.name);
  if (demos.length) out.push('', `## Demos (${demos.length}) — fetch the source with \`get_demo\``, '', ...demoLines(demos));
  return out.join('\n');
}

export function getHook(catalog: Catalog, args: { name: string }): ToolResult {
  const hook = catalog.hook(args.name);
  if (hook) return { text: hookPage(catalog, hook) };

  const alias = catalog.alias(args.name);
  if (alias?.hook) {
    const { component, hook: attached } = alias;
    return {
      text: [
        `# ${attached.name}`,
        '',
        ...(attached.summary ? [attached.summary, ''] : []),
        `- Documented with: \`${component.name}\` (\`get_component { "name": "${component.name}" }\`)`,
        `- Import: \`import { ${attached.name} } from '${component.package}';\``,
        ...(attached.signature ? ['', '## Definition', '', '```ts', attached.signature, '```'] : []),
      ].join('\n'),
    };
  }
  if (catalog.component(args.name) || alias) return fail(`\`${args.name}\` is a component, not a hook. Use \`get_component\`.`);
  return fail(
    `No hook named \`${args.name}\`.${didYouMean(catalog.suggest(args.name, hookNames(catalog)))} Use \`search_docs\` to find one by what it does, or \`list_hooks\` for the catalog.`
  );
}

// ---------------------------------------------------------------------------
// get_demo
// ---------------------------------------------------------------------------

const fenceLanguage = (file: string) => file.split('.').pop() ?? 'tsx';

function demoPage(demo: SnapshotDemo): string {
  const out = [`# ${demo.id} — ${demo.title}`, ''];
  if (demo.description) out.push(demo.description, '');
  out.push('```tsx', demo.code.trimEnd(), '```');
  for (const file of demo.files ?? []) out.push('', `\`${file.name}\``, '', `\`\`\`${fenceLanguage(file.name)}`, file.code.trimEnd(), '```');
  if (demo.sourceUrl) out.push('', `Source: ${demo.sourceUrl}`);
  return out.join('\n');
}

export function getDemo(catalog: Catalog, args: { id?: string; component?: string; demo?: string }): ToolResult {
  let owner = args.component?.trim();
  let name = args.demo?.trim();

  if (args.id) {
    const found = catalog.demo(args.id);
    if (found) return { text: demoPage(found) };
    const dot = args.id.indexOf('.');
    owner = dot === -1 ? args.id.trim() : args.id.slice(0, dot).trim();
    name = dot === -1 ? undefined : args.id.slice(dot + 1).trim();
  }
  if (!owner) return fail('Pass a demo `id` such as `Button.basic`, or a `component` (or hook) name with an optional `demo` name.');

  const resolved = catalog.component(owner)?.name ?? catalog.hook(owner)?.name ?? catalog.alias(owner)?.component.name;
  if (!resolved) {
    return fail(
      `No component or hook named \`${owner}\`.${didYouMean(catalog.suggest(owner, [...componentNames(catalog), ...hookNames(catalog)]))}`
    );
  }
  const demos = catalog.demosOf(resolved);
  if (!demos.length) return { text: `\`${resolved}\` has no demos.` };

  if (name) {
    const wanted = name.toLowerCase();
    const match = demos.find((demo) => demo.name.toLowerCase() === wanted) ?? demos.find((demo) => demo.title.toLowerCase() === wanted);
    if (match) return { text: demoPage(match) };
    return fail(
      [
        `\`${resolved}\` has no demo \`${name}\`.${didYouMean(catalog.suggest(name, demos.map((demo) => demo.name)))}`,
        '',
        `Demos of \`${resolved}\`:`,
        ...demoLines(demos),
      ].join('\n')
    );
  }
  if (demos.length === 1) return { text: demoPage(demos[0]) };
  return {
    text: [`# ${resolved} demos (${demos.length})`, '', ...demoLines(demos), '', 'Call `get_demo` again with one of these ids for the source.'].join('\n'),
  };
}

// ---------------------------------------------------------------------------
// search_docs
// ---------------------------------------------------------------------------

const SEARCH_TYPES = ['component', 'hook', 'demo', 'guide'] as const;

export function searchDocs(catalog: Catalog, args: { query: string; type?: SearchType; limit?: number }): ToolResult {
  const query = args.query.trim();
  if (!query) return fail('Pass a `query`: a component name, a prop, or a few words about what you need.');
  const limit = Math.min(Math.max(Math.trunc(args.limit ?? SEARCH_DEFAULT_LIMIT), 1), SEARCH_MAX_LIMIT);
  const hits = catalog.search(query, { types: args.type ? [args.type] : undefined, limit });
  if (!hits.length) {
    const near = catalog.suggest(query, [...componentNames(catalog), ...hookNames(catalog)]);
    return {
      text: `No results for "${query}"${args.type ? ` in ${args.type}s` : ''}.${didYouMean(near)} Try fewer or different words, or \`list_components\` / \`list_hooks\`.`,
    };
  }
  const lines = hits.map((hit, index) => {
    const pkg = hit.package && hit.package !== '@plocks/ui' ? `, ${hit.package}` : '';
    return `${index + 1}. **${hit.name}** (${hit.type}${pkg}) — ${clip(hit.description, 150)}\n   \`${hit.fetch}\``;
  });
  return { text: [`# Results for "${query}" (${hits.length})`, '', ...lines].join('\n') };
}

// ---------------------------------------------------------------------------
// get_guide
// ---------------------------------------------------------------------------

function guideIndex(catalog: Catalog): string[] {
  return catalog.snapshot.guides.map((guide) => `- \`${guide.id}\` — ${guide.title}${guide.summary ? `: ${clip(guide.summary, 160)}` : ''}`);
}

export function getGuide(catalog: Catalog, args: { topic?: string } = {}): ToolResult {
  const { guides } = catalog.snapshot;
  if (!args.topic?.trim()) {
    return { text: [`# plocks guides (${guides.length})`, '', ...guideIndex(catalog), '', 'Call `get_guide` with one of these topics.'].join('\n') };
  }
  const guide = catalog.guide(args.topic);
  if (guide) return { text: guide.body.trimEnd() };

  // Fall back to the guide that says the most about the topic.
  const [best] = catalog.search(args.topic, { types: ['guide'], limit: 1 });
  const matched = best && guides.find((entry) => entry.id === best.name);
  if (matched && best.score >= 5) return { text: `_Closest guide to "${args.topic}": \`${matched.id}\`._\n\n${matched.body.trimEnd()}` };

  return fail(
    [`No guide for \`${args.topic}\`.${didYouMean(catalog.suggest(args.topic, guides.map((entry) => entry.id)))}`, '', 'Guides:', ...guideIndex(catalog)].join('\n')
  );
}

// ---------------------------------------------------------------------------
// Catalog overview (also served as a resource)
// ---------------------------------------------------------------------------

export function catalogOverview(catalog: Catalog): string {
  const { snapshot } = catalog;
  return [
    '# plocks documentation catalog',
    '',
    `Packages: ${snapshot.packages.map((pkg) => `\`${pkg.name}\` ${pkg.version}`).join(', ')}`,
    '',
    listComponents(catalog).text,
    '',
    listHooks(catalog).text,
    '',
    getGuide(catalog).text,
  ].join('\n');
}

// ---------------------------------------------------------------------------
// Definitions
// ---------------------------------------------------------------------------

export const TOOLS: ToolDefinition[] = [
  {
    name: 'list_components',
    title: 'List plocks components',
    description:
      'List the components and charts in the plocks React Native UI library (@plocks/ui and its companion packages). With no arguments it returns every name grouped by package; with `package` or `category` it adds a one-line description for each.',
    inputSchema: {
      package: z.string().optional().describe('Package to list, e.g. "ui", "charts", "dates" or "@plocks/schedule".'),
      category: z.string().optional().describe('Category to list, e.g. "input", "layout", "overlay", "data", "navigation", "charts".'),
    },
    handler: listComponents,
  },
  {
    name: 'list_hooks',
    title: 'List plocks hooks',
    description:
      'List the React hooks plocks exports. With no arguments it returns every name grouped by category; with `category` it adds a one-line description for each.',
    inputSchema: {
      category: z.string().optional().describe('Category to list, e.g. "state", "accessibility", "keyboard", "layout", "theme".'),
    },
    handler: listHooks,
  },
  {
    name: 'get_component',
    title: 'Get a plocks component',
    description:
      'Look up one plocks component or chart by name: description, package and import line, the release that added it, category, props (type, default, description), related hooks, supporting types and the ids of its demos. Call this before writing code that uses the component — the props are the source of truth.',
    inputSchema: {
      name: z.string().describe('Component name, e.g. "Button", "DataTable", "LineChart". Subcomponents such as "AppShellHeader" resolve to their page.'),
      include_inherited: z
        .boolean()
        .optional()
        .describe('List the shared props (spacing, sizing, field props, …) in full instead of by name. Default false.'),
      prop: z.string().optional().describe('Return only this prop, with its untruncated description.'),
    },
    handler: getComponent,
  },
  {
    name: 'get_hook',
    title: 'Get a plocks hook',
    description: 'Look up one plocks hook by name: description, import line, its signature with option and return types, and the ids of its demos.',
    inputSchema: {
      name: z.string().describe('Hook name, e.g. "useDisclosure", "useForm", "useBreakpoint".'),
    },
    handler: getHook,
  },
  {
    name: 'get_demo',
    title: 'Get a plocks demo',
    description:
      'Fetch the source of one documented example: a complete module with real imports and an exported `Demo` component, plus any fixture files it imports. Pass the demo `id` from get_component / get_hook / search_docs, or a `component` with a `demo` name. With only `component` it lists that component\'s demos.',
    inputSchema: {
      id: z.string().optional().describe('Demo id, e.g. "Button.basic" or "useDisclosure.basic".'),
      component: z.string().optional().describe('Component or hook name, used with or instead of `demo`.'),
      demo: z.string().optional().describe('Demo name or title within `component`, e.g. "basic".'),
    },
    handler: getDemo,
  },
  {
    name: 'search_docs',
    title: 'Search the plocks docs',
    description:
      'Search plocks components, hooks, demos and guides by name, tag, description or prop name. Use it to find the right component for a need ("date range input", "bottom sheet", "onSortChange") when you do not know the name. Returns ranked results, each with the call that fetches it.',
    inputSchema: {
      query: z.string().describe('A name, a prop, or a few words about what you need.'),
      type: z.enum(SEARCH_TYPES).optional().describe('Only return results of this type.'),
      limit: z.number().int().min(1).max(SEARCH_MAX_LIMIT).optional().describe(`Maximum results. Default ${SEARCH_DEFAULT_LIMIT}.`),
    },
    handler: searchDocs,
  },
  {
    name: 'get_guide',
    title: 'Get a plocks guide',
    description:
      'Read a plocks guide, such as installation and provider setup, theming and dark mode, the props shared by most components, the library-wide conventions, or the release notes. With no `topic` it lists the guides.',
    inputSchema: {
      topic: z.string().optional().describe('Guide id or a common word for it, e.g. "setup", "install", "theming", "dark-mode", "icons", "i18n", "changelog" (the latest release).'),
    },
    handler: getGuide,
  },
];

/** The tools a snapshot can back: `get_guide` is left out when it has no guides, and names the ones it has. */
export function toolsFor(catalog: Catalog): ToolDefinition[] {
  const { guides } = catalog.snapshot;
  const topics = guides.filter((guide) => !guide.id.startsWith('changelog-')).map((guide) => `"${guide.id}"`);
  const releases = guides.filter((guide) => guide.id.startsWith('changelog-')).map((guide) => guide.id.slice('changelog-'.length));
  if (releases.length) topics.push(`"changelog-<version>" (${releases.join(', ')})`);
  return TOOLS.filter((tool) => tool.name !== 'get_guide' || guides.length > 0).map((tool) =>
    tool.name === 'get_guide' ? { ...tool, description: `${tool.description} Topics: ${topics.join(', ')}.` } : tool
  );
}
