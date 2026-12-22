# plocks i18n

Built-in lightweight internationalization layer.

## Features
- Locale & fallback locale
- Nested keys with dot notation
- Function & template ({{param}}) interpolation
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
