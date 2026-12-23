import { ThemeScope } from '../../../../packages/ui/src/core/theme/ThemeProvider';
import React, { useMemo, useState } from 'react';
import { Platform, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Badge, Button, Card, CopyButton, Flex, Input, Slider, Switch, Text, ToggleButton, ToggleGroup, Title, getBuiltInTheme, useTheme, contrastRatio, normalizeHex, resolveVariantRoles, useMounted } from '@plocks/ui';
import { CodeBlock } from '@plocks/code';
import { CopyPromptButton } from '../CopyPromptButton';
import { SITE_URL } from '../../config/urls';
import { BASE_SHADE_RANGE, colorSettingsFromQuery, designTheme, exportTheme, HUE_SHIFT_LIMIT, INITIAL_SETTINGS, NEUTRAL_TINT_MAX, THEME_FILE_NAME, themePrompt } from './model';

function Preview() {
  const theme = useTheme();
  const filled = resolveVariantRoles(theme, { variant: 'filled', color: 'primary' });
  const pairs = [
    { label: 'Body text', foreground: theme.text.primary, background: theme.backgrounds.surface },
    { label: 'Links', foreground: theme.text.link, background: theme.backgrounds.surface },
    { label: 'Button label', foreground: filled.text, background: filled.fill },
    // The neutral the app shell's chrome is drawn in, which a neutral tint recolors.
    { label: 'Text on neutrals', foreground: theme.text.primary, background: theme.colors.gray[theme.colorScheme === 'dark' ? 1 : 0] },
  ];
  const ramps = [['Primary', theme.colors.primary], ['Gray', theme.colors.gray]] as const;
  return <Card p="lg" style={{ backgroundColor: theme.backgrounds.surface }}>
    <Flex direction="column" gap="md">
      <Flex direction="row" justify="space-between" align="center" wrap="wrap" gap="sm">
        <Text fw="semibold">Your workspace</Text><Badge variant="light">Pro plan</Badge>
      </Flex>
      <Title order={3}>Make it feel like you.</Title>
      <Text c="secondary">A preview of your color, typography, spacing, and corner choices.</Text>
      <Input label="Project name" defaultValue="My next big idea" />
      <Flex direction="row" gap="sm" wrap="wrap">
        <Button variant="filled">Save project</Button><Button variant="outline">Invite team</Button><Button variant="link">View activity</Button>
      </Flex>
      {ramps.map(([name, ramp]) => <Flex key={name} direction="row" gap={4} wrap="wrap">
        {ramp.map((color, index) => <View key={index} accessibilityLabel={`${name} ${index}: ${color}`} style={{ backgroundColor: color, width: 28, height: 28, borderRadius: 4 }} />)}
      </Flex>)}
      <Text fw="semibold">Contrast checks</Text>
      {pairs.map(pair => { const ratio = contrastRatio(pair.foreground, pair.background); return <Flex key={pair.label} direction="row" justify="space-between" gap="sm" wrap="wrap">
        <Text size="sm">{pair.label}</Text><Text size="sm" c={ratio >= 4.5 ? 'success' : 'error'}>{ratio.toFixed(2)}:1 · {ratio >= 4.5 ? 'Pass' : 'Needs attention'}</Text>
      </Flex>; })}
      <Text size="xs" c="secondary">Normal text target: 4.5:1. Check your complete screens and custom colors before shipping.</Text>
    </Flex>
  </Card>;
}

export function ThemeDesigner() {
  const [settings, setSettings] = useState(INITIAL_SETTINGS);
  const [brandInput, setBrandInput] = useState(INITIAL_SETTINGS.brand);
  const [scheme, setScheme] = useState<'light' | 'dark'>('light');
  const [showCode, setShowCode] = useState(false);
  const bases = useMemo(() => ({ light: getBuiltInTheme('light'), dark: getBuiltInTheme('dark') }), []);
  const theme = useMemo(() => designTheme(settings, bases), [settings, bases]);
  const code = useMemo(() => exportTheme(theme, { settings, bases }), [theme, settings, bases]);
  // A palette handed over in the URL (the home page's "Open in theme designer").
  // Applied once mounted: the page is prerendered without a query string, so
  // the first client render has to match that.
  const { primary, hue, shade, tint, mono } = useLocalSearchParams();
  const mounted = useMounted();
  const query = mounted ? JSON.stringify([primary, hue, shade, tint, mono]) : null;
  const [appliedQuery, setAppliedQuery] = useState<string | null>(null);
  if (query !== appliedQuery) {
    setAppliedQuery(query);
    const colors = colorSettingsFromQuery({ primary, hue, shade, tint, mono });
    if (colors) {
      setSettings(current => ({ ...current, ...colors }));
      setBrandInput(colors.brand);
    }
  }
  const prompt = useMemo(() => themePrompt(code, SITE_URL), [code]);
  const download = () => {
    const url = URL.createObjectURL(new Blob([code], { type: 'text/typescript' }));
    const anchor = document.createElement('a'); anchor.href = url; anchor.download = THEME_FILE_NAME; anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return <Flex direction="column" gap="lg">
    <Flex direction="row" gap="lg" wrap="wrap" align="flex-start">
      <Card p="lg" style={{ flexGrow: 1, flexBasis: 280, minWidth: 0 }}>
        <Flex direction="column" gap="lg">
          <Title order={2} size="xl">Design tokens</Title>
          <Input label="Brand color" value={brandInput} error={normalizeHex(brandInput) ? undefined : 'Use a hex color such as #2563eb'} onChangeText={value => { setBrandInput(value); const brand = normalizeHex(value); if (brand) setSettings(current => ({ ...current, brand })); }} />
          <Switch label="Monochrome primary" checked={settings.monochrome} onChange={monochrome => setSettings(current => ({ ...current, monochrome }))} />
          <Slider label={`Hue shift: ${settings.hueShift}°`} min={-HUE_SHIFT_LIMIT} max={HUE_SHIFT_LIMIT} step={1} disabled={settings.monochrome} value={settings.hueShift} onChange={hueShift => setSettings(current => ({ ...current, hueShift }))} />
          <Slider label={`Base shade: ${settings.baseShade}`} min={BASE_SHADE_RANGE[0]} max={BASE_SHADE_RANGE[1]} step={1} disabled={settings.monochrome} value={settings.baseShade} onChange={baseShade => setSettings(current => ({ ...current, baseShade }))} />
          <Slider label={`Tint neutrals: ${Math.round(settings.neutralTint * 100)}%`} min={0} max={NEUTRAL_TINT_MAX} step={0.01} value={settings.neutralTint} onChange={neutralTint => setSettings(current => ({ ...current, neutralTint }))} />
          <Slider label={`Corner radius: ${settings.radius}px`} min={0} max={24} value={settings.radius} onChange={radius => setSettings(current => ({ ...current, radius }))} />
          <Slider label={`Text scale: ${Math.round(settings.fontScale * 100)}%`} min={0.85} max={1.3} step={0.05} value={settings.fontScale} onChange={fontScale => setSettings(current => ({ ...current, fontScale }))} />
          <Slider label={`Spacing: ${Math.round(settings.density * 100)}%`} min={0.75} max={1.25} step={0.05} value={settings.density} onChange={density => setSettings(current => ({ ...current, density }))} />
          <Button variant="ghost" onPress={() => { setSettings(INITIAL_SETTINGS); setBrandInput(INITIAL_SETTINGS.brand); }}>Reset theme</Button>
        </Flex>
      </Card>
      <View style={{ flexGrow: 2, flexBasis: 380, minWidth: 0, gap: 16 }}>
        <ToggleGroup value={scheme} exclusive required onChange={value => { if (value === 'light' || value === 'dark') setScheme(value); }}>
          <ToggleButton value="light">Light preview</ToggleButton><ToggleButton value="dark">Dark preview</ToggleButton>
        </ToggleGroup>
        <ThemeScope inherit={false} theme={theme[scheme]}><Preview /></ThemeScope>
      </View>
    </Flex>
    <Card p="lg">
      <Flex direction="column" gap="md">
        <Title order={2} size="xl">Use your theme</Title>
        <Text>Export includes light and dark themes. Pass appTheme to PlocksProvider to keep automatic color-scheme switching.</Text>
        <Flex direction="row" gap="sm" wrap="wrap">
          <CopyButton value={code} label="Copy theme" iconOnly={false} disableToast />
          <CopyPromptButton prompt={prompt} size="md" toastMessage="Paste it into your AI coding agent to apply this theme." />
          {Platform.OS === 'web' && <Button onPress={download}>Download TypeScript</Button>}
          <Button variant="outline" onPress={() => setShowCode(value => !value)}>{showCode ? 'Hide code' : 'Show code'}</Button>
        </Flex>
        {showCode && <CodeBlock language="typescript">{code}</CodeBlock>}
      </Flex>
    </Card>
  </Flex>;
}
