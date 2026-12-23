/**
 * The docs snapshot bundled into the package as dist/data.json.
 *
 * build.mjs writes it from the docs generator's output (see
 * src/build-snapshot.mjs); the server reads nothing else at runtime.
 */

export interface SnapshotProp {
  name: string;
  type: string;
  required?: true;
  description?: string;
  defaultValue?: string;
  /** The union behind a named type, e.g. `'single' | 'multiple'`. */
  values?: string;
  /** The shared props interface this prop is inherited from. */
  from?: string;
}

/** A hook documented on a component page rather than on its own. */
export interface AttachedHook {
  name: string;
  signature?: string;
  summary?: string;
}

export interface SnapshotComponent {
  name: string;
  /** Display title when it differs from the name, e.g. "Line Chart". */
  title?: string;
  description: string;
  package: string;
  importLine: string;
  category: string;
  since?: string;
  status?: string;
  tags: string[];
  /** Other exports documented on this page, e.g. `AppShellHeader`. */
  subcomponents: string[];
  hooks: AttachedHook[];
  accessibility?: string;
  /** Indexes into `Snapshot.props`. */
  props: number[];
  /** Supporting type declarations, as a Markdown code block. */
  types?: string;
  docsUrl: string;
  sourceUrl?: string;
  /** Demo ids, in docs order. */
  demos: string[];
}

export interface SnapshotHook {
  name: string;
  description: string;
  package: string;
  importLine: string;
  category: string;
  since?: string;
  status?: string;
  tags: string[];
  /** The hook's signature and option types, as a Markdown code block. */
  definition?: string;
  docsUrl: string;
  sourceUrl?: string;
  demos: string[];
}

export interface SnapshotDemoFile {
  name: string;
  code: string;
}

export interface SnapshotDemo {
  /** `<Owner>.<demo>`, e.g. `Button.basic`. */
  id: string;
  kind: 'component' | 'hook';
  /** The component or hook the demo belongs to. */
  owner: string;
  /** The demo's folder name, e.g. `basic`. */
  name: string;
  title: string;
  description?: string;
  tags: string[];
  code: string;
  /** Fixtures the demo imports, e.g. `data.ts`. */
  files?: SnapshotDemoFile[];
  sourceUrl?: string;
}

export interface SnapshotGuide {
  /** e.g. `getting-started`, `theming`, `faq`. */
  id: string;
  title: string;
  summary: string;
  body: string;
}

export interface SnapshotPackage {
  name: string;
  version: string;
}

export interface Snapshot {
  schema: 1;
  packages: SnapshotPackage[];
  /** Deduplicated props; components point into it by index. */
  props: SnapshotProp[];
  components: SnapshotComponent[];
  hooks: SnapshotHook[];
  demos: SnapshotDemo[];
  guides: SnapshotGuide[];
}
