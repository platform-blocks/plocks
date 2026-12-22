import catalog from './catalog.json';

/** Generated from public package exports and docs metadata by catalog:sync. */
export const CATALOG_COUNTS = {
  uiComponents: catalog.uiComponentCount,
  components: catalog.componentCount - catalog.chartEntryCount,
  charts: catalog.chartTypeCount,
  hooks: catalog.hookCount,
} as const;
