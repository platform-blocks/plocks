#!/usr/bin/env tsx
/** Finalize the independently exported Expo apps and their browsable source pages. */
import fs from 'node:fs';
import path from 'node:path';
import { EXAMPLE_APPS } from '../config/exampleApps';
import { SITE_URL } from '../config/urls';
import { componentPackageSlug, componentRoute } from '../utils/componentRoute';

const demosDir = path.resolve(process.argv[2] ?? path.resolve(__dirname, '../dist/demos'));
const appsDir = path.resolve(__dirname, '../../../../examples/apps');
const startMarker = '<!--plocks-demo-seo-->';
const endMarker = '<!--/plocks-demo-seo-->';

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]!);
}

function inject(file: string, title: string, description: string, canonical: string, image: string, body: string, source: boolean) {
  let html = fs.readFileSync(file, 'utf8');
  html = html.replace(new RegExp(`${startMarker}[\\s\\S]*?${endMarker}`, 'g'), '');
  html = html.replace(/<title\b[^>]*>[\s\S]*?<\/title>/i, '');
  const structuredData = {
    '@context': 'https://schema.org',
    '@type': source ? 'SoftwareSourceCode' : 'WebApplication',
    name: title, description, url: canonical, image: SITE_URL + image,
    ...(source ? { programmingLanguage: 'TypeScript' } : { applicationCategory: 'DeveloperApplication' }),
  };
  const block = [
    startMarker,
    `<title>${escapeHtml(title)}</title>`,
    `<meta name="description" content="${escapeHtml(description)}">`,
    `<link rel="canonical" href="${canonical}">`,
    '<meta property="og:type" content="website">',
    `<meta property="og:title" content="${escapeHtml(title)}">`,
    `<meta property="og:description" content="${escapeHtml(description)}">`,
    `<meta property="og:url" content="${canonical}">`,
    `<meta property="og:image" content="${SITE_URL}${image}">`,
    '<meta name="twitter:card" content="summary_large_image">',
    `<script type="application/ld+json">${JSON.stringify(structuredData).replace(/</g, '\\u003c')}</script>`,
    endMarker,
  ].join('');
  const slot = source ? /<main>/i : /<div id="root">/i;
  if (!/<head\b/i.test(html) || !slot.test(html)) throw new Error(`Missing export markup in ${file}`);
  html = html.replace(/(<head\b[^>]*>)/i, (_, head) => head + block)
    .replace(slot, tag => tag + startMarker + body + endMarker);
  fs.writeFileSync(file, html);
}

const exported = fs.readdirSync(demosDir, { withFileTypes: true })
  .filter(entry => entry.isDirectory()).map(entry => entry.name).sort();
const expected = EXAMPLE_APPS.map(app => app.slug).sort();
if (exported.join() !== expected.join()) throw new Error('Demo exports do not match the examples registry.');

for (const app of EXAMPLE_APPS) {
  const route = `/demos/${app.slug}/`;
  const image = `/images/demos/${app.slug}.jpg`;
  const project = path.join(appsDir, app.slug);
  const readme = fs.readFileSync(path.join(project, 'README.md'), 'utf8');
  const intro = readme.split(/\r?\n\s*\r?\n/).find(paragraph => /^[A-Za-z]/.test(paragraph));
  if (!intro) throw new Error(`Missing README introduction for ${app.slug}`);
  const summary = escapeHtml(intro.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/[`*]/g, '').trim());
  const names = new Set<string>();
  const appSource = fs.readFileSync(path.join(project, 'App.tsx'), 'utf8');
  for (const match of appSource.matchAll(/import\s*\{([^}]+)\}\s*from\s*['"]@plocks\/([^'"]+)['"]/g)) {
    for (const specifier of match[1].split(',')) {
      const name = specifier.trim().split(/\s+as\s+/)[0];
      if (componentPackageSlug(name) === match[2]) names.add(name);
    }
  }
  const links = [...names].sort().map(name => `<a href="${componentRoute(name)}">${escapeHtml(name)}</a>`);
  const title = escapeHtml(app.title);
  const sourceIntro = `<article><img src="${image}" alt="${title} app preview" width="600" height="315" style="max-width:100%;height:auto"><p>${summary}</p>${links.length ? '<p>Components used: ' + links.join(', ') + '</p>' : ''}<p><a href="${route}">Run the ${title} demo</a> · <a href="/examples/">Browse Expo examples</a></p></article>`;
  const initialContent = `<main><h1>${title} Expo demo</h1><p>${summary}</p><a href="${route}source.html">View the ${title} source code</a></main>`;
  const dest = path.join(demosDir, app.slug);
  inject(path.join(dest, 'index.html'), `${app.title} Expo demo | plocks`, app.description, SITE_URL + route, image, initialContent, false);
  inject(path.join(dest, 'source.html'), `${app.title} Expo demo source | plocks`, app.description, SITE_URL + route + 'source.html', image, sourceIntro, true);
}
console.log(`Finalized ${expected.length} demos and their source pages.`);
