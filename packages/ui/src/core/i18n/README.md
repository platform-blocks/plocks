# plocks i18n

Built-in lightweight internationalization layer.

## Features
- Locale & fallback locale
- Nested keys with dot notation
- Function & template ({{param}}) interpolation
- Plural forms chosen by `count` (`key_one` / `key_other` …)
- Number / Date / RelativeTime helpers bound to current locale
- `Text` component support via `tx` + `txParams` props

## Quick Start
```tsx
<PlocksProvider locale="en" fallbackLocale="en" i18nResources={{
  en: { translation: { greeting: 'Hello {{name}}' } },
  fr: { translation: { greeting: 'Bonjour {{name}}' } }
}}>
  <Text tx="greeting" txParams={{ name: 'World' }} />
</PlocksProvider>
```

## Manual Hook Usage
```tsx
import { useI18n } from '@plocks/ui';
const { t, setLocale, formatNumber } = useI18n();
```

## Plurals
When `t` is called with a numeric `count`, it first looks for a plural form of
the key: `key_<category>` (the locale's CLDR category for that count: `zero`,
`one`, `two`, `few`, `many` or `other`), then `key_other`, then the plain `key`.
Categories come from `Intl.PluralRules`; on runtimes without it, 1 is `one`
and everything else `other`. Each locale in the chain (active, fallback,
built-in English) is searched with its own rules before moving to the next.

```tsx
const resources = {
  en: { translation: { items_one: '{{count}} item', items_other: '{{count}} items' } },
  pl: { translation: { items_one: '{{count}} element', items_few: '{{count}} elementy', items_many: '{{count}} elementów', items_other: '{{count}} elementu' } },
};
t('items', { count: 3 }); // "3 items" / "3 elementy"
```

The built-in catalog uses this for `plocks.countdown_days`, `plocks.countdown_hours`
and `plocks.countdown_minutes` (the phrase `Stat.Countdown` gives screen readers);
`ComponentMessages` accepts every category for those keys.

## Missing Keys
Provide `onMissingKey` inside `i18nResources` config via custom wrapper if you want logging.


## Library control labels

`DEFAULT_COMPONENT_MESSAGES` exports the built-in `plocks.*` message catalog.
Override individual keys alongside your application messages. `ComponentMessages`
type-checks overrides; `ComponentMessageKey` is the union of supported keys.
Explicit labels on components take priority. Missing component keys use English,
even when no provider is mounted. Dates and number formatting still use the
active locale through `Intl`.

```tsx
import { PlocksProvider, createPseudoLocale, type ComponentMessages } from '@plocks/ui';

const fr = {
  'plocks.search': 'Rechercher',
  'plocks.next_page': 'Page suivante',
  'plocks.selected': '{{count}} sélectionnés',
} satisfies ComponentMessages;

<PlocksProvider locale="fr" i18nResources={{
  fr: { translation: fr },
  'en-XA': { translation: createPseudoLocale() },
}}>{children}</PlocksProvider>
```

The docs Localization page includes expanded text and an Arabic RTL preview.
Set `direction={{ initialDirection: 'rtl' }}` for an RTL application; locale and
layout direction are independent. App-authored labels and content remain the
application's responsibility. Charts are independent of `@plocks/ui`; translate
`accessibility.labels` and `accessibility.summary` on each chart.
