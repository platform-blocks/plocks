import React, { useState } from 'react';
import { Card, DirectionProvider, Flex, I18nProvider, Input, Pagination, PasswordInput, Text, ToggleButton, ToggleGroup, createPseudoLocale, type ComponentMessages } from '@plocks/ui';

const ar: ComponentMessages = {
  'plocks.search': 'بحث', 'plocks.pagination': 'ترقيم الصفحات', 'plocks.next_page': 'الصفحة التالية',
  'plocks.previous_page': 'الصفحة السابقة', 'plocks.first_page': 'الصفحة الأولى', 'plocks.last_page': 'الصفحة الأخيرة',
  'plocks.page': 'صفحة {{page}}', 'plocks.page_range': '{{start}}–{{end}} من {{total}}',
  'plocks.rows_per_page': 'صفوف في الصفحة', 'plocks.per_page': '{{count}} / صفحة',
  'plocks.show_password': 'إظهار كلمة المرور', 'plocks.hide_password': 'إخفاء كلمة المرور',
  'plocks.clear': 'مسح',
};
const resources = { 'en-XA': { translation: createPseudoLocale() }, ar: { translation: ar } };

export function BuiltinLocalizationPreview() {
  const [locale, setLocale] = useState('en');
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(10);
  return <Flex direction="column" gap="md">
    <Text variant="h2">Built-in control labels</Text>
    <Text>Override the plocks.* keys in your translation resources. Untranslated keys fall back to English, and explicit component labels still take priority.</Text>
    <ToggleGroup exclusive required value={locale} onChange={value => { if (typeof value === 'string') setLocale(value); }}>
      <ToggleButton value="en">English</ToggleButton><ToggleButton value="en-XA">Expanded preview</ToggleButton><ToggleButton value="ar">العربية · RTL</ToggleButton>
    </ToggleGroup>
    <I18nProvider initial={{ locale, resources }}>
      <DirectionProvider key={locale === 'ar' ? 'rtl' : 'ltr'} initialDirection={locale === 'ar' ? 'rtl' : 'ltr'}>
        <Card p="md"><Flex direction="column" gap="md">
          <Input label={locale === 'ar' ? 'البريد الإلكتروني' : 'Email'} defaultValue="ada@example.com" clearable />
          <PasswordInput label={locale === 'ar' ? 'كلمة المرور' : 'Password'} defaultValue="example" />
          <Pagination value={page} onChange={setPage} total={5} totalItems={50} showTotal showSizeChanger pageSize={size} onPageSizeChange={setSize} />
        </Flex></Card>
      </DirectionProvider>
    </I18nProvider>
    <Text size="sm" c="secondary">The Arabic example translates this preview. Supply translations for the remaining catalog keys in your app. The expanded preview helps spot clipped labels before adding a new language.</Text>
  </Flex>;
}
