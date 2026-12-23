/**
 * The data layer: lookups, name suggestions and search over a snapshot.
 * Pure — it takes the snapshot as a value, so the tools are testable without
 * a server or a built package.
 */
import type {
  AttachedHook,
  Snapshot,
  SnapshotComponent,
  SnapshotDemo,
  SnapshotGuide,
  SnapshotHook,
  SnapshotProp,
} from './types';

/** Other words people use for a guide. Only applied to guides the snapshot has. */
const GUIDE_ALIASES: Record<string, string[]> = {
  'getting-started': ['setup', 'set-up', 'install', 'installation', 'quickstart', 'quick-start', 'start', 'provider'],
  theming: ['theme', 'themes', 'dark-mode', 'color-scheme', 'colors', 'palette'],
  'shared-props': ['props', 'style-props', 'spacing', 'sizing', 'tokens', 'field-props', 'chart-props'],
  icons: ['icon', 'icon-names'],
  accessibility: ['a11y'],
  localization: ['i18n', 'l10n', 'translation', 'translations', 'locale'],
  conventions: ['overview', 'rules', 'choosing', 'which-component'],
  contributing: ['contribute', 'development'],
  faq: ['faqs', 'questions'],
};

const CHANGELOG_ALIASES = ['changelog', 'release-notes', 'releases', 'whats-new', 'latest'];

/** A shared props interface is collapsed to its prop names once this many components use it. */
const SHARED_GROUP_MIN_COMPONENTS = 8;

export type SearchType = 'component' | 'hook' | 'demo' | 'guide';

export interface SearchHit {
  type: SearchType;
  name: string;
  score: number;
  description: string;
  package?: string;
  /** How to fetch the full entry. */
  fetch: string;
}

export interface ComponentAlias {
  component: SnapshotComponent;
  /** Set when the name is a hook documented on the component's page. */
  hook?: AttachedHook;
}

export interface Catalog {
  snapshot: Snapshot;
  component(name: string): SnapshotComponent | undefined;
  /** A subcomponent (`AppShellHeader`) or a hook documented on a component page (`useAccordion`). */
  alias(name: string): ComponentAlias | undefined;
  hook(name: string): SnapshotHook | undefined;
  demo(id: string): SnapshotDemo | undefined;
  demosOf(owner: string): SnapshotDemo[];
  guide(topic: string): SnapshotGuide | undefined;
  propsOf(component: SnapshotComponent): SnapshotProp[];
  /** True when the props interface is shared widely enough to list by name only. */
  isSharedGroup(group: string): boolean;
  packageName(input: string): string | undefined;
  version(packageName: string): string | undefined;
  componentCategories(): string[];
  hookCategories(): string[];
  suggest(name: string, candidates: Iterable<string>, limit?: number): string[];
  search(query: string, options?: { types?: SearchType[]; limit?: number }): SearchHit[];
}

const key = (value: string) => value.trim().toLowerCase();
const slug = (value: string) => key(value).replace(/[\s_]+/g, '-');

/** `DatePickerInput` → `date`, `picker`, `input`. */
export function nameTokens(name: string): string[] {
  return name
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

const STOP_WORDS = new Set([
  'a', 'an', 'and', 'are', 'can', 'do', 'does', 'for', 'how', 'i', 'in', 'is', 'it', 'my', 'of', 'on', 'or',
  'the', 'to', 'use', 'using', 'what', 'with',
]);

export function queryTokens(query: string): string[] {
  const tokens = query
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length > 1 || /\d/.test(token));
  const kept = tokens.filter((token) => !STOP_WORDS.has(token));
  return [...new Set(kept.length ? kept : tokens)];
}

export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  let previous = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i++) {
    const current = [i];
    for (let j = 1; j <= b.length; j++) {
      current[j] = Math.min(
        previous[j] + 1,
        current[j - 1] + 1,
        previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
    }
    previous = current;
  }
  return previous[b.length];
}

interface SearchDoc {
  type: SearchType;
  name: string;
  nameLower: string;
  nameTokens: Set<string>;
  aliases: string[];
  tags: Set<string>;
  props: Set<string>;
  title: string;
  description: string;
  body: string;
  package?: string;
  fetch: string;
  weight: number;
}

/** A token and its singular/plural twin, so `buttons` finds `button`. */
const variants = (token: string) => (token.endsWith('s') && token.length > 3 ? [token, token.slice(0, -1)] : [token, `${token}s`]);

function scoreDoc(doc: SearchDoc, tokens: string[], phrase: string): number {
  let score = 0;
  let matched = 0;
  for (const token of tokens) {
    let best = 0;
    for (const form of variants(token)) {
      if (doc.nameLower === form) best = Math.max(best, 60);
      else if (doc.nameTokens.has(form)) best = Math.max(best, 30);
      else if (doc.nameLower.includes(form)) best = Math.max(best, 18);
      if (doc.aliases.some((alias) => alias === form)) best = Math.max(best, 26);
      else if (doc.aliases.some((alias) => alias.includes(form))) best = Math.max(best, 14);
      if (doc.tags.has(form)) best = Math.max(best, 14);
      if (doc.props.has(form)) best = Math.max(best, 10);
      if (doc.title.includes(form)) best = Math.max(best, 9);
      if (doc.description.includes(form)) best = Math.max(best, 5);
      if (doc.body && doc.body.includes(form)) best = Math.max(best, 3);
    }
    if (best) matched++;
    score += best;
  }
  if (!matched) return 0;
  // An entry that answers the whole query beats one that matches a single word well.
  if (matched === tokens.length && tokens.length > 1) score *= 1.5;
  else if (tokens.length > 1) score *= matched / tokens.length;
  if (doc.nameLower === phrase) score += 100;
  return score * doc.weight;
}

export function createCatalog(snapshot: Snapshot): Catalog {
  const components = new Map(snapshot.components.map((component) => [key(component.name), component]));
  const hooks = new Map(snapshot.hooks.map((hook) => [key(hook.name), hook]));
  const demos = new Map(snapshot.demos.map((demo) => [key(demo.id), demo]));
  const versions = new Map(snapshot.packages.map((pkg) => [pkg.name, pkg.version]));

  const aliases = new Map<string, ComponentAlias>();
  for (const component of snapshot.components) {
    for (const name of component.subcomponents) {
      if (!components.has(key(name)) && !aliases.has(key(name))) aliases.set(key(name), { component });
    }
    for (const hook of component.hooks) {
      if (!hooks.has(key(hook.name)) && !aliases.has(key(hook.name))) aliases.set(key(hook.name), { component, hook });
    }
  }

  const demosByOwner = new Map<string, SnapshotDemo[]>();
  for (const demo of snapshot.demos) {
    const owner = key(demo.owner);
    demosByOwner.set(owner, [...(demosByOwner.get(owner) ?? []), demo]);
  }

  const guides = new Map<string, SnapshotGuide>();
  for (const guide of snapshot.guides) {
    guides.set(slug(guide.id), guide);
    guides.set(slug(guide.title), guide);
  }
  for (const guide of snapshot.guides) {
    for (const alias of GUIDE_ALIASES[guide.id] ?? []) if (!guides.has(alias)) guides.set(alias, guide);
  }
  // The release notes are one guide per release, newest first; the bare words mean the latest.
  const latestRelease = snapshot.guides.find((guide) => guide.id.startsWith('changelog-'));
  if (latestRelease) {
    for (const alias of CHANGELOG_ALIASES) if (!guides.has(alias)) guides.set(alias, latestRelease);
  }

  const groupUsage = new Map<string, number>();
  for (const component of snapshot.components) {
    const groups = new Set(component.props.map((index) => snapshot.props[index]?.from).filter(Boolean) as string[]);
    for (const group of groups) groupUsage.set(group, (groupUsage.get(group) ?? 0) + 1);
  }

  const packageNames = [...new Set([...snapshot.packages.map((pkg) => pkg.name), ...snapshot.components.map((c) => c.package)])];

  let docs: SearchDoc[] | undefined;
  const searchDocs = (): SearchDoc[] => {
    if (docs) return docs;
    const doc = (
      type: SearchType,
      name: string,
      fields: Partial<Pick<SearchDoc, 'aliases' | 'title' | 'description' | 'body' | 'package'>> & {
        tags?: string[];
        props?: string[];
        fetch: string;
        weight: number;
      }
    ): SearchDoc => ({
      type,
      name,
      nameLower: name.toLowerCase(),
      nameTokens: new Set(nameTokens(name)),
      aliases: (fields.aliases ?? []).map((alias) => alias.toLowerCase()),
      tags: new Set((fields.tags ?? []).flatMap((tag) => [tag.toLowerCase(), ...nameTokens(tag)])),
      props: new Set((fields.props ?? []).map((prop) => prop.toLowerCase())),
      title: (fields.title ?? '').toLowerCase(),
      description: (fields.description ?? '').toLowerCase(),
      body: (fields.body ?? '').toLowerCase(),
      package: fields.package,
      fetch: fields.fetch,
      weight: fields.weight,
    });
    docs = [
      ...snapshot.components.map((component) =>
        doc('component', component.name, {
          aliases: [...component.subcomponents, ...component.hooks.map((hook) => hook.name)],
          tags: [...component.tags, component.category],
          // Own props only: every component has `m`, `style` and the other shared ones.
          props: component.props.map((index) => snapshot.props[index]).filter((prop) => !prop.from).map((prop) => prop.name),
          title: component.title,
          description: component.description,
          // What its demos show is what the component can do.
          body: (demosByOwner.get(key(component.name)) ?? []).map((demo) => `${demo.name} ${demo.title} ${demo.tags.join(' ')}`).join(' '),
          package: component.package,
          fetch: `get_component { "name": "${component.name}" }`,
          weight: 1,
        })
      ),
      ...snapshot.hooks.map((hook) =>
        doc('hook', hook.name, {
          tags: [...hook.tags, hook.category],
          description: hook.description,
          body: (demosByOwner.get(key(hook.name)) ?? []).map((demo) => `${demo.name} ${demo.title}`).join(' '),
          package: hook.package,
          fetch: `get_hook { "name": "${hook.name}" }`,
          weight: 1,
        })
      ),
      ...snapshot.demos.map((demo) =>
        doc('demo', demo.id, {
          tags: demo.tags,
          title: demo.title,
          description: demo.description,
          fetch: `get_demo { "id": "${demo.id}" }`,
          weight: 0.55,
        })
      ),
      ...snapshot.guides.map((guide) =>
        doc('guide', guide.id, {
          aliases: GUIDE_ALIASES[guide.id] ?? (guide.id.startsWith('changelog-') ? ['changelog', 'release'] : []),
          title: guide.title,
          description: guide.summary,
          body: guide.body,
          fetch: `get_guide { "topic": "${guide.id}" }`,
          weight: 0.9,
        })
      ),
    ];
    return docs;
  };

  const originalDescriptions = new Map<string, string>();
  for (const component of snapshot.components) originalDescriptions.set(`component:${component.name}`, component.description);
  for (const hook of snapshot.hooks) originalDescriptions.set(`hook:${hook.name}`, hook.description);
  for (const demo of snapshot.demos) originalDescriptions.set(`demo:${demo.id}`, [demo.title, demo.description].filter(Boolean).join(' — '));
  for (const guide of snapshot.guides) originalDescriptions.set(`guide:${guide.id}`, [guide.title, guide.summary].filter(Boolean).join(' — '));

  const catalog: Catalog = {
    snapshot,
    component: (name) => components.get(key(name)),
    alias: (name) => aliases.get(key(name)),
    hook: (name) => hooks.get(key(name)),
    demo: (id) => demos.get(key(id)),
    demosOf: (owner) => demosByOwner.get(key(owner)) ?? [],
    guide: (topic) => guides.get(slug(topic)),
    propsOf: (component) => component.props.map((index) => snapshot.props[index]).filter(Boolean),
    isSharedGroup: (group) => (groupUsage.get(group) ?? 0) >= SHARED_GROUP_MIN_COMPONENTS,
    packageName(input) {
      const wanted = key(input).replace(/^@plocks\//, '');
      return packageNames.find((name) => name.replace(/^@plocks\//, '') === wanted);
    },
    version: (packageName) => versions.get(packageName),
    componentCategories: () => [...new Set(snapshot.components.map((component) => component.category))].sort(),
    hookCategories: () => [...new Set(snapshot.hooks.map((hook) => hook.category))].sort(),
    suggest(name, candidates, limit = 5) {
      const wanted = key(name);
      if (!wanted) return [];
      const ranked: { candidate: string; rank: number }[] = [];
      for (const candidate of new Set(candidates)) {
        const lower = candidate.toLowerCase();
        let rank: number;
        if (lower.startsWith(wanted) || wanted.startsWith(lower)) rank = 0;
        else if (lower.includes(wanted) || wanted.includes(lower)) rank = 1;
        else {
          const distance = levenshtein(wanted, lower);
          if (distance > Math.max(1, Math.floor(Math.max(wanted.length, lower.length) / 3))) continue;
          rank = 1 + distance;
        }
        ranked.push({ candidate, rank: rank + Math.abs(lower.length - wanted.length) / 100 });
      }
      return ranked.sort((a, b) => a.rank - b.rank || a.candidate.localeCompare(b.candidate)).slice(0, limit).map((entry) => entry.candidate);
    },
    search(query, options = {}) {
      const tokens = queryTokens(query);
      if (!tokens.length) return [];
      const phrase = query.trim().toLowerCase();
      const types = options.types?.length ? new Set(options.types) : undefined;
      const hits: SearchHit[] = [];
      for (const doc of searchDocs()) {
        if (types && !types.has(doc.type)) continue;
        const score = scoreDoc(doc, tokens, phrase);
        if (score <= 0) continue;
        hits.push({
          type: doc.type,
          name: doc.name,
          score: Math.round(score * 10) / 10,
          description: originalDescriptions.get(`${doc.type}:${doc.name}`) ?? '',
          package: doc.package,
          fetch: doc.fetch,
        });
      }
      return hits.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name)).slice(0, options.limit ?? 10);
    },
  };
  return catalog;
}
