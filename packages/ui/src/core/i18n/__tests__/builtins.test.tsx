import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text, Pressable } from 'react-native';
import { I18nProvider, pluralCategory, useI18n } from '../I18nContext';
import { createPseudoLocale } from '../messages';
import type { ComponentMessages } from '../messages';
import { Pagination } from '../../../components/Pagination';

function Probe() {
  const { t, setLocale } = useI18n();
  return <><Text>{t('plocks.search')}</Text><Text>{t('plocks.selected', { count: 3 })}</Text>
    <Pressable accessibilityRole="button" accessibilityLabel="Switch" onPress={() => setLocale('fr')} /></>;
}
it('uses built-in English without a provider', () => {
  render(<Probe />);
  expect(screen.getByText('Search')).toBeTruthy();
  expect(screen.getByText('3 selected')).toBeTruthy();
});
it('switches locale live, respecting overrides and falling back per missing key', () => {
  render(<I18nProvider initial={{ locale: 'en', resources: { fr: { translation: { 'plocks.search': 'Rechercher' } } } }}><Probe /></I18nProvider>);
  fireEvent.press(screen.getByLabelText('Switch'));
  expect(screen.getByText('Rechercher')).toBeTruthy();
  expect(screen.getByText('3 selected')).toBeTruthy();
});
it('translates pagination accessible labels while explicit props win', () => {
  render(<I18nProvider initial={{ locale: 'fr', resources: { fr: { translation: { 'plocks.next_page': 'Page suivante' } } } }}><Pagination total={3} accessibilityLabels={{ previous: 'Go back' }} /></I18nProvider>);
  expect(screen.getByLabelText('Page suivante')).toBeTruthy();
  expect(screen.getByLabelText('Go back')).toBeTruthy();
});
it('expands pseudo-localized text without changing interpolation tokens', () => {
  const result = createPseudoLocale({ sample: 'Remove {{name}} filter' }).sample;
  expect(result).toContain('{{name}}');
  expect(result.length).toBeGreaterThan('Remove {{name}} filter'.length);
});

describe('plural forms', () => {
  function Count({ k, count }: { k: string; count: number }) {
    const { t } = useI18n();
    return <Text>{t(k, { count })}</Text>;
  }
  it('picks the built-in English form by count without a provider', () => {
    render(<><Count k="plocks.countdown_days" count={1} /><Count k="plocks.countdown_hours" count={2} /><Count k="plocks.countdown_minutes" count={0} /></>);
    expect(screen.getByText('1 day')).toBeTruthy();
    expect(screen.getByText('2 hours')).toBeTruthy();
    expect(screen.getByText('0 minutes')).toBeTruthy();
  });
  it('uses the categories of the active locale and falls back form by form', () => {
    const pl = {
      'plocks.countdown_days_one': '{{count}} dzień',
      'plocks.countdown_days_few': '{{count}} dni (few)',
      'plocks.countdown_days_many': '{{count}} dni (many)',
      'plocks.countdown_days_other': '{{count}} dnia',
      // Only the catch-all form: every count uses it.
      'plocks.countdown_hours_other': '{{count}} godz.',
    } satisfies ComponentMessages;
    render(
      <I18nProvider initial={{ locale: 'pl', resources: { pl: { translation: pl } } }}>
        <Count k="plocks.countdown_days" count={1} /><Count k="plocks.countdown_days" count={3} /><Count k="plocks.countdown_days" count={5} />
        <Count k="plocks.countdown_hours" count={1} /><Count k="plocks.countdown_minutes" count={1} />
      </I18nProvider>
    );
    expect(screen.getByText('1 dzień')).toBeTruthy();
    expect(screen.getByText(`3 dni (${pluralCategory('pl', 3)})`)).toBeTruthy();
    expect(screen.getByText(`5 dni (${pluralCategory('pl', 5)})`)).toBeTruthy();
    expect(screen.getByText('1 godz.')).toBeTruthy();
    expect(screen.getByText('1 minute')).toBeTruthy();
  });
  it('leaves keys without plural forms alone, and lets an app add forms to them', () => {
    const en = { 'plocks.selected_one': '{{count}} row selected', items_one: '{{count}} item', items_other: '{{count}} items' };
    render(
      <I18nProvider initial={{ locale: 'en', resources: { en: { translation: en } } }}>
        <Count k="plocks.selected" count={1} /><Count k="plocks.selected" count={4} /><Count k="items" count={1} /><Count k="items" count={2} />
      </I18nProvider>
    );
    expect(screen.getByText('1 row selected')).toBeTruthy();
    expect(screen.getByText('4 selected')).toBeTruthy();
    expect(screen.getByText('1 item')).toBeTruthy();
    expect(screen.getByText('2 items')).toBeTruthy();
  });
  it('falls back to one / other where Intl.PluralRules is missing', () => {
    const intl = Intl as { PluralRules?: typeof Intl.PluralRules };
    const original = intl.PluralRules;
    intl.PluralRules = undefined; // simulating a runtime without it
    try {
      expect(pluralCategory('xx-test', 1)).toBe('one');
      expect(pluralCategory('xx-test', 0)).toBe('other');
      expect(pluralCategory('xx-test', 7)).toBe('other');
    } finally {
      intl.PluralRules = original;
    }
  });
});
