import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text, Pressable } from 'react-native';
import { I18nProvider, useI18n } from '../I18nContext';
import { createPseudoLocale } from '../messages';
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
