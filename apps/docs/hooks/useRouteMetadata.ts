import { useEffect } from 'react';
import { canonicalUrl, formatTitle, jsonLdForRoute, resolveRouteMeta } from '../config/routeSeo';
import markdownRoutes from '../data/generated/llms-routes.json';

/** Keep the exported head in sync when Expo Router reuses a document on the web. */
export function useRouteMetadata(pathname: string) {
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const head = document.head;
    const canonical = head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) return; // The native/dev shell and the noindex fallback have no exported head.

    const url = canonicalUrl(pathname);
    const { title, description } = resolveRouteMeta(pathname);
    canonical.href = url;
    for (const [selector, content] of [
      ['meta[name="description"],meta[property="og:description"],meta[name="twitter:description"]', description],
      ['meta[property="og:title"],meta[name="twitter:title"]', formatTitle(title)],
      ['meta[property="og:url"]', url],
    ]) {
      head.querySelectorAll<HTMLMetaElement>(selector).forEach(tag => { tag.content = content; });
    }
    const structured = head.querySelector('script[type="application/ld+json"]');
    if (structured) {
      const graph = jsonLdForRoute(pathname);
      structured.textContent = JSON.stringify(graph.length === 1 ? graph[0] : graph);
    }
    const route = pathname.replace(/\/$/, '') || '/';
    const alternate = head.querySelector<HTMLLinkElement>('link[rel="alternate"][type="text/markdown"]');
    if (Object.hasOwn(markdownRoutes, route)) {
      const link = alternate ?? document.createElement('link');
      link.rel = 'alternate';
      link.type = 'text/markdown';
      link.href = route + '.md';
      if (!alternate) head.append(link);
    } else {
      alternate?.remove();
    }
  }, [pathname]);
}
