#!/usr/bin/env tsx
/**
 * Post-build SEO finalizer for the static web export.
 *
 * Expo Router static rendering prerenders each route to its own HTML file, but
 * expo-router/head's <Head> is focus-gated (it renders null unless the screen is
 * focused), so per-route <title>/description/canonical tags do not reliably land
 * in the prerendered HTML. Instead of wiring <Head> into every screen, we inject
 * the correct metadata here — deterministically, per file — using the shared
 * route→metadata resolver in config/routeSeo.ts (the same source of truth the app
 * uses). This runs once, over dist/, and is idempotent.
 *
 * It also:
 *   - writes dist/404.html from dist/index.html (GitHub Pages SPA fallback),
 *   - marks the 404 / not-found shells noindex, and
 *   - serves each page's LLM Markdown at `<route>.md` (`/ui/Button.md`)
 *     and links it from the page's head, using the route map
 *     scripts/generate-llms.ts writes — so an agent that appends `.md` to a
 *     docs URL, or follows the alternate link, gets the Markdown.
 */
import fs from 'fs';
import path from 'path';
import { glob } from 'glob';
import {
  resolveRouteMeta,
  canonicalUrl,
  formatTitle,
  jsonLdForRoute,
  SITE_NAME,
  DEFAULT_OG_IMAGE,
} from '../config/routeSeo';
import components from '../data/generated/components-meta.json';
import { componentRoute } from '../utils/componentRoute';
import { TWITTER_HANDLE } from '../config/urls';

const distDir = path.join(__dirname, '..', 'dist');
const MARK_START = '<!--plocks-seo-->';
const MARK_END = '<!--/plocks-seo-->';

const NOINDEX_FILES = new Set(['404.html', '+not-found.html']);

/** Site route → Markdown path under dist/, written by scripts/generate-llms.ts. */
function loadMarkdownRoutes(): Record<string, string> {
  const file = path.join(__dirname, '..', 'data', 'generated', 'llms-routes.json');
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    console.warn('⚠️  llms-routes.json not found — run generate-llms first; skipping Markdown alternates.');
    return {};
  }
}

const markdownRoutes = loadMarkdownRoutes();

function escapeAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/** Map a dist-relative HTML file path to its site route pathname. */
function fileToRoute(file: string): string {
  let route = '/' + file.replace(/\\/g, '/').replace(/\.html$/, '');
  route = route.replace(/\/index$/, '');
  return route === '' ? '/' : route;
}

/** Files that are not real, indexable routes. */
function isSkippable(file: string): boolean {
  const base = path.basename(file);
  return base.includes('[') || base.startsWith('+') || base === '_sitemap.html';
}

function buildSeoBlock(file: string): string {
  const noindex = NOINDEX_FILES.has(file);
  const route = fileToRoute(file);
  const meta = resolveRouteMeta(route);
  const title = escapeAttr(formatTitle(meta.title));
  const desc = escapeAttr(meta.description);
  const canonical = escapeAttr(canonicalUrl(route));

  const lines = [MARK_START, `<title>${title}</title>`, `<meta name="description" content="${desc}"/>`];

  if (noindex) {
    lines.push('<meta name="robots" content="noindex,follow"/>');
  } else {
    lines.push(`<link rel="canonical" href="${canonical}"/>`);
    lines.push('<meta property="og:type" content="website"/>');
    lines.push(`<meta property="og:site_name" content="${escapeAttr(SITE_NAME)}"/>`);
    lines.push(`<meta property="og:title" content="${title}"/>`);
    lines.push(`<meta property="og:description" content="${desc}"/>`);
    lines.push(`<meta property="og:url" content="${canonical}"/>`);
    lines.push(`<meta property="og:image" content="${escapeAttr(DEFAULT_OG_IMAGE)}"/>`);
    lines.push('<meta name="twitter:card" content="summary_large_image"/>');
    lines.push(`<meta name="twitter:site" content="${TWITTER_HANDLE}"/>`);
    lines.push(`<meta name="twitter:title" content="${title}"/>`);
    lines.push(`<meta name="twitter:description" content="${desc}"/>`);
    lines.push(`<meta name="twitter:image" content="${escapeAttr(DEFAULT_OG_IMAGE)}"/>`);

    // The same page as Markdown, for agents (see markdownRoutes).
    if (markdownRoutes[route]) {
      lines.push(`<link rel="alternate" type="text/markdown" href="${escapeAttr(`${route}.md`)}"/>`);
    }

    // JSON-LD structured data (indexable pages only).
    const graph = jsonLdForRoute(route);
    if (graph.length > 0) {
      // Escape `<` so a value can never break out of the <script> element.
      const json = JSON.stringify(graph.length === 1 ? graph[0] : graph).replace(/</g, '\\u003c');
      lines.push(`<script type="application/ld+json">${json}</script>`);
    }
  }
  lines.push(MARK_END);
  return lines.join('');
}

function injectInto(html: string, file: string): string {
  // Remove any previously injected block (idempotency).
  html = html.replace(new RegExp(`${MARK_START}[\\s\\S]*?${MARK_END}`), '');
  // Remove the prerenderer's (empty) <title> so we don't end up with two.
  html = html.replace(/<title\b[^>]*>[\s\S]*?<\/title>/i, '');

  const block = buildSeoBlock(file);
  // Insert right after the opening <head> tag.
  return html.replace(/(<head\b[^>]*>)/i, `$1${block}`);
}

async function main(): Promise<void> {
  if (!fs.existsSync(distDir)) {
    console.error('❌ dist/ not found. Run "expo export --platform web" first.');
    process.exit(1);
  }

  // Expo emits both /ui/Button.html and /(reference)/ui/Button.html for
  // generated route-group pages. Only the public canonical paths are published.
  // Verify the mirrors exist before removing these generated aliases.
  for (const alias of await glob('(reference)/**/*.html', { cwd: distDir })) {
    const canonical = alias.replace(/^\(reference\)\//, '');
    if (!fs.existsSync(path.join(distDir, canonical))) throw new Error(`Missing canonical export for ${alias}`);
  }
  fs.rmSync(path.join(distDir, '(reference)'), { recursive: true, force: true });

  // GitHub Pages SPA fallback (created before injection so it gets tags too).
  const indexPath = path.join(distDir, 'index.html');
  if (fs.existsSync(indexPath)) {
    fs.copyFileSync(indexPath, path.join(distDir, '404.html'));
    console.log('✅ Wrote dist/404.html (GitHub Pages SPA fallback)');
  } else {
    console.warn('⚠️  dist/index.html not found — skipped 404.html');
  }

  // `<route>.md` beside each page's HTML: a copy of its /llms Markdown, since
  // GitHub Pages has no rewrites.
  let aliases = 0;
  for (const [route, source] of Object.entries(markdownRoutes)) {
    const from = path.join(distDir, source);
    if (!fs.existsSync(from)) continue;
    const to = path.join(distDir, `${route.replace(/^\//, '')}.md`);
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.copyFileSync(from, to);
    aliases++;
  }

  const htmlFiles = await glob('**/*.html', { cwd: distDir });
  let injected = 0;
  let skipped = 0;
  const titles = new Map<string, string[]>();

  for (const file of htmlFiles) {
    if (file.startsWith('demos/')) continue;
    if (isSkippable(file) && !NOINDEX_FILES.has(file)) {
      skipped++;
      continue;
    }
    const filePath = path.join(distDir, file);
    const html = fs.readFileSync(filePath, 'utf8');
    if (!/<head\b[^>]*>/i.test(html)) {
      skipped++;
      continue;
    }
    if (html.includes('<!--plocks-legacy-redirect-->')) continue;
    const next = injectInto(html, file);
    fs.writeFileSync(filePath, next, 'utf8');
    injected++;

    const route = fileToRoute(file);
    const t = formatTitle(resolveRouteMeta(route).title);
    if (!NOINDEX_FILES.has(file)) {
      titles.set(t, [...(titles.get(t) ?? []), file]);
    }
  }

  // Pages has no HTTP redirect rules. Serve a real, zero-delay redirect
  // document for old bookmarks, package READMEs, and clients without JS.
  const legacyDirectory = path.join(distDir, 'components');
  fs.mkdirSync(legacyDirectory, { recursive: true });
  for (const name of Object.keys(components)) {
    const target = componentRoute(name);
    if (!fs.existsSync(path.join(distDir, target.slice(1) + '.html'))) {
      throw new Error(`Missing destination for /components/${name}: ${target}`);
    }
    const href = escapeAttr(target);
    const html = `<!doctype html><html lang="en"><head><!--plocks-legacy-redirect--><meta charset="utf-8"><title>${escapeAttr(name)} documentation</title><link rel="canonical" href="${escapeAttr(canonicalUrl(target))}"><meta http-equiv="refresh" content="0;url=${href}"></head><body><a href="${href}">Open the ${escapeAttr(name)} documentation</a></body></html>`;
    fs.writeFileSync(path.join(legacyDirectory, name + '.html'), html);
  }

  const dupes = [...titles.entries()].filter(([, files]) => files.length > 1);

  console.log('\n📊 SEO injection summary');
  console.log(`   Pages injected: ${injected}`);
  console.log(`   Files skipped:  ${skipped} (dynamic templates / sitemap)`);
  console.log(`   Markdown aliases: ${aliases} (<route>.md)`);
  if (dupes.length > 0) {
    console.log(`   ⚠️  ${dupes.length} duplicate title(s):`);
    dupes.slice(0, 10).forEach(([t, files]) => console.log(`      "${t}" → ${files.join(', ')}`));
  } else {
    console.log('   ✅ All injected titles are unique');
  }
  console.log('');
}

main().catch((error) => {
  console.error('Error finalizing web build:', error);
  process.exit(1);
});
