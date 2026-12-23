import { DEFAULT_COMPONENT_MESSAGES } from './messages';
import React, { createContext, useContext, useState, useCallback, useMemo } from 'react';
import { useLatestCallback } from '../hooks/useLatestCallback';
import { warnOnce } from '../utils/logger';
import type {
  I18nConfig,
  I18nContextValue,
  TranslationDictionary,
  TranslationFunction,
  TranslationParams,
} from './types';

const defaultConfig: I18nConfig = {
  locale: 'en',
  fallbackLocale: 'en',
  resources: { en: { translation: {} } },
  pluralSeparator: '::'
};

const I18nContext = createContext<I18nContextValue | null>(null);

// Hermes builds can omit Intl.RelativeTimeFormat. Keep the formatter usable
// without requiring every app to install a global polyfill.
function formatRelativeTime(locale: string, value: number, unit: Intl.RelativeTimeFormatUnit, opts?: Intl.RelativeTimeFormatOptions): string {
  if (typeof Intl.RelativeTimeFormat === 'function') {
    return new Intl.RelativeTimeFormat(locale, opts).format(value, unit);
  }
  const singular = unit.replace(/s$/, '');
  const amount = new Intl.NumberFormat(locale, { maximumFractionDigits: 3 }).format(Math.abs(value));
  const label = opts?.style === 'narrow'
    ? ({ second: 's', minute: 'm', hour: 'h', day: 'd', week: 'w', month: 'mo', quarter: 'q', year: 'y' } as Record<string, string>)[singular]
    : `${singular}${Math.abs(value) === 1 ? '' : 's'}`;
  if (opts?.numeric === 'auto' && value === 0) {
    if (singular === 'day') return 'today';
    if (singular === 'week') return 'this week';
    if (singular === 'month') return 'this month';
    if (singular === 'year') return 'this year';
  }
  if (opts?.numeric === 'auto' && singular === 'day' && value === -1) return 'yesterday';
  if (opts?.numeric === 'auto' && singular === 'day' && value === 1) return 'tomorrow';
  return value < 0 ? `${amount} ${label} ago` : `in ${amount} ${label}`;
}

type TranslationEntry = string | TranslationFunction;

const isEntry = (value: unknown): value is TranslationEntry =>
  typeof value === 'string' || typeof value === 'function';

function resolveKey(dict: TranslationDictionary | undefined, key: string): TranslationEntry | undefined {
  if (!dict) return undefined;
  if (key in dict) {
    const entry = dict[key];
    return isEntry(entry) ? entry : undefined;
  }
  // Support nested keys with dot notation
  if (key.includes('.')) {
    const parts = key.split('.');
    let cur: TranslationDictionary[string] | undefined = dict;
    for (const p of parts) {
      if (cur && typeof cur === 'object') cur = cur[p]; else return undefined;
    }
    if (isEntry(cur)) return cur;
  }
  return undefined;
}

const pluralRules = new Map<string, Intl.PluralRules | null>();

/**
 * CLDR plural category of `count` in `locale` ("one", "few", "other"…).
 * Without `Intl.PluralRules` (some Hermes builds) it is "one" for exactly 1
 * and "other" for everything else.
 */
export function pluralCategory(locale: string, count: number): string {
  let rules = pluralRules.get(locale);
  if (rules === undefined) {
    try {
      rules = typeof Intl !== 'undefined' && typeof Intl.PluralRules === 'function' ? new Intl.PluralRules(locale) : null;
    } catch {
      rules = null; // not a locale this runtime knows
    }
    pluralRules.set(locale, rules);
  }
  return rules ? rules.select(count) : count === 1 ? 'one' : 'other';
}

/**
 * Looks `key` up in one dictionary. With a numeric `count` the plural form is
 * tried first: `key_<category>` for the dictionary's locale, then `key_other`,
 * then the bare `key`.
 */
function resolveEntry(dict: TranslationDictionary | undefined, locale: string, key: string, params?: TranslationParams): TranslationEntry | undefined {
  if (!dict) return undefined;
  const count = params?.count;
  if (typeof count === 'number' && Number.isFinite(count)) {
    const plural = resolveKey(dict, `${key}_${pluralCategory(locale, count)}`) ?? resolveKey(dict, `${key}_other`);
    if (plural !== undefined) return plural;
  }
  return resolveKey(dict, key);
}

const render = (entry: TranslationEntry, params?: TranslationParams) =>
  typeof entry === 'function' ? entry(params || {}) : interpolate(entry, params);

const hasPluralDefault = (key: string) => `${key}_other` in DEFAULT_COMPONENT_MESSAGES;

/** Built-in English copy for `key`, used when nothing else translates it. `undefined` for an unknown key. */
function translateDefault(key: string, params?: TranslationParams): string | undefined {
  const entry = resolveEntry(DEFAULT_COMPONENT_MESSAGES, 'en', key, params);
  return entry === undefined ? undefined : render(entry, params);
}

export interface I18nProviderProps {
  initial?: Partial<I18nConfig>;
  children: React.ReactNode;
}

export const I18nProvider: React.FC<I18nProviderProps> = ({ initial, children }) => {
  const propLocale = initial?.locale ?? defaultConfig.locale;
  const fallbackLocale = initial?.fallbackLocale ?? defaultConfig.fallbackLocale;
  const resourcesProp = initial?.resources;
  // Diagnostics callback: read through a ref so an inline function doesn't
  // rebuild `t` (and re-render every translated Text) on each parent render.
  const onMissingKey = useLatestCallback(initial?.onMissingKey);

  // Keyed on the individual fields, not the `initial` object, which callers
  // usually build inline.
  const resources = useMemo(
    () => ({ ...defaultConfig.resources, ...(resourcesProp || {}) }),
    [resourcesProp]
  );

  const [locale, setLocale] = useState(propLocale);
  // Follow the `locale` prop when it changes (adjusting state during render,
  // so there's no extra committed frame in the old locale).
  const [syncedPropLocale, setSyncedPropLocale] = useState(propLocale);
  if (syncedPropLocale !== propLocale) {
    setSyncedPropLocale(propLocale);
    setLocale(propLocale);
  }

  const t = useCallback((key: string, params?: TranslationParams) => {
    const entry = resolveEntry(resources[locale]?.translation, locale, key, params)
      ?? resolveEntry(resources[fallbackLocale]?.translation, fallbackLocale, key, params);
    if (entry !== undefined) return render(entry, params);
    const builtin = translateDefault(key, params);
    if (builtin !== undefined) return builtin;
    onMissingKey(key, locale);
    return key; // return key as last resort
  }, [locale, resources, fallbackLocale, onMissingKey]);

  const formatNumber = useCallback((value: number, opts?: Intl.NumberFormatOptions) => new Intl.NumberFormat(locale, opts).format(value), [locale]);
  const formatDate = useCallback((value: Date, opts?: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale, opts).format(value), [locale]);
  const relativeTime = useCallback((value: number, unit: Intl.RelativeTimeFormatUnit, opts?: Intl.RelativeTimeFormatOptions) => formatRelativeTime(locale, value, unit, opts), [locale]);
  const hasKey = useCallback((key: string) => !!resolveKey(resources[locale]?.translation, key) || !!resolveKey(resources[fallbackLocale]?.translation, key) || key in DEFAULT_COMPONENT_MESSAGES || hasPluralDefault(key), [locale, resources, fallbackLocale]);

  const value = useMemo<I18nContextValue>(() => ({ locale, setLocale, t, formatNumber, formatDate, formatRelativeTime: relativeTime, hasKey }), [locale, t, formatNumber, formatDate, relativeTime, hasKey]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
};

function interpolate(entry: string, params?: TranslationParams): string {
  if (!params || !Object.keys(params).length) return entry;
  return entry.replace(/{{(.*?)}}/g, (_, p) => {
    const v = params[p.trim()];
    return v == null ? '' : String(v);
  });
}

// Used when no I18nProvider is mounted, so library components (Text, inputs…)
// render standalone instead of throwing. Keys resolve to themselves.
const FALLBACK_I18N: I18nContextValue = {
  locale: defaultConfig.locale,
  setLocale: () => {
    warnOnce('i18n.setLocale', 'setLocale() has no effect without an I18nProvider (mounted by PlocksProvider).');
  },
  t: (key, params) => translateDefault(key, params) ?? interpolate(key, params),
  formatNumber: (value, opts) => new Intl.NumberFormat(defaultConfig.locale, opts).format(value),
  formatDate: (value, opts) => new Intl.DateTimeFormat(defaultConfig.locale, opts).format(value),
  formatRelativeTime: (value, unit, opts) => formatRelativeTime(defaultConfig.locale, value, unit, opts),
  hasKey: (key) => key in DEFAULT_COMPONENT_MESSAGES || hasPluralDefault(key),
};

/** The active i18n context, or an English pass-through when no provider is mounted. */
export function useI18n(): I18nContextValue {
  return useContext(I18nContext) ?? FALLBACK_I18N;
}
