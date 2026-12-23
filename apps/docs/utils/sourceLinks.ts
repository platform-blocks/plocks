/**
 * Where a docs page's content lives in the repository.
 *
 * One place for the GitHub URL shapes and for the per-page source paths, shared
 * by the "Source" row on component pages and the "Edit this page" links, so the
 * two can never point at different branches or layouts. JSX-free.
 */
import { GITHUB_REPO } from '../config/urls';

/** The branch the published docs are built from. */
export const GITHUB_BRANCH = 'main';

/** View a file or folder on GitHub. */
export function githubBlobUrl(repoPath: string): string {
  return `${GITHUB_REPO}/blob/${GITHUB_BRANCH}/${repoPath}`;
}

/** Open a file in GitHub's editor (which forks first for readers without write access). */
export function githubEditUrl(repoPath: string): string {
  return `${GITHUB_REPO}/edit/${GITHUB_BRANCH}/${repoPath}`;
}

interface ComponentSourceMeta {
  category?: string;
  sourcePath?: string;
  docsPath?: string;
}

/**
 * A component's source folder. `sourcePath` comes from generate-demos.ts; the
 * package layout is the fallback for generated artifacts that predate it.
 */
export function componentSourcePath(component: string, meta?: ComponentSourceMeta | null): string {
  return meta?.sourcePath
    || `packages/${meta?.category === 'charts' ? 'charts' : 'ui'}/src/components/${component}`;
}

/** The file a component page's prose is written in: its `meta/component.md`. */
export function componentDocsPath(component: string, meta?: ComponentSourceMeta | null): string {
  return meta?.docsPath || `${componentSourcePath(component, meta)}/meta/component.md`;
}

/** The file a hook page's prose is written in. Every documented hook has one (generate-demos.ts reads it). */
export function hookDocsPath(hook: string): string {
  return `packages/ui/src/hooks/${hook}/meta/hook.md`;
}

/**
 * The file behind each guide page, keyed by route. Guides keep their prose in a
 * JSX-free config module (or, for localization, the English message bundle), so
 * that is the file a correction belongs in — not the route's screen component.
 */
export const GUIDE_SOURCE_PATHS: Record<string, string> = {
  '/getting-started': 'apps/docs/config/gettingStarted.ts',
  '/accessibility': 'apps/docs/config/accessibility.ts',
  '/localization': 'apps/docs/i18n/locales/en/common.json',
  '/contribute': 'apps/docs/config/contribute.ts',
  '/extensions': 'apps/docs/config/extensions.ts',
  '/faq': 'apps/docs/config/faq.ts',
  '/llms': 'apps/docs/config/llmsDocs.ts',
};
