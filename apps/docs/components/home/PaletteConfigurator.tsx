import React, { useEffect, useId, useState } from 'react';
import { Block, Button, Card, ColorSwatch, Skeleton, Text, getBuiltInTheme } from '@plocks/ui';
import { RouteLink } from '../RouteLink';
import { colorQuery } from '../theme-designer/model';
import { setSitePalette, useSitePalette } from '../../utils/sitePalette';

// Brand colors to try, taken from the library's own palettes (the 600 step of
// the light ramps) so they are the same swatches in either scheme.
const palettes = getBuiltInTheme('light').colors;
const PRESETS = ([
  ['Violet', 'violet'], ['Pink', 'pink'], ['Red', 'error'], ['Amber', 'amber'], ['Green', 'success'], ['Cyan', 'cyan'],
] as const).flatMap(([name, key]) => {
  const color = palettes[key]?.[6];
  return color ? [{ name, color }] : [];
});

type Controls = React.ComponentType;

/**
 * The home page's palette control: pick a primary color and the whole site is
 * re-themed from it, live, through the site's own provider (see
 * components/layout/Providers.tsx).
 *
 * What is prerendered is only this row, whose markup does not depend on the
 * reader's scheme or choice — so it hydrates as it was painted and never moves
 * the page. The custom color, neutral tint and light/dark controls are a
 * separate chunk, fetched the first time "Customize" opens them.
 */
export default function PaletteConfigurator() {
  const palette = useSitePalette();
  const panelId = useId();
  const [open, setOpen] = useState(false);
  const [panel, setPanel] = useState<{ Controls: Controls | null } | null>(null);

  useEffect(() => {
    if (!open || panel) return;
    let active = true;
    import('./PaletteControls')
      .then(module => { if (active) setPanel({ Controls: module.default }); })
      .catch(() => { if (active) setPanel({ Controls: null }); });
    return () => { active = false; };
  }, [open, panel]);

  const Controls = panel?.Controls;

  return (
    <Card p="md">
      <Block gap="md">
        <Block direction="row" align="center" justify="space-between" wrap="wrap" gap="md">
          <Block direction="row" align="center" wrap="wrap" gap="md">
            <Block gap={2}>
              <Text fw="semibold">Try it in your color</Text>
              <Text size="sm" c="secondary">Recolors this site until you reload.</Text>
            </Block>
            <Block direction="row" align="center" wrap="wrap" gap="xs" role="group" aria-label="Primary color">
              {PRESETS.map(({ name, color }) => (
                <ColorSwatch
                  key={name}
                  color={color}
                  size={32}
                  accessibilityLabel={name}
                  selected={palette?.brand.toLowerCase() === color.toLowerCase()}
                  onPress={() => setSitePalette({ brand: color, neutralTint: palette?.neutralTint ?? 0 })}
                />
              ))}
            </Block>
          </Block>
          <Block direction="row" align="center" wrap="wrap" gap="sm">
            <Button title="Customize" size="sm" variant="outline" aria-expanded={open} aria-controls={open ? panelId : undefined} onPress={() => setOpen(value => !value)} />
            <Button title="Reset" size="sm" variant="subtle" disabled={!palette} accessibilityLabel="Reset colors" onPress={() => setSitePalette(null)} />
            <RouteLink href={`/theming${colorQuery(palette ?? {})}`}>
              <Text size="sm" c="link">Open in theme designer</Text>
            </RouteLink>
          </Block>
        </Block>
        {open && (
          <Block id={panelId}>
            {!panel ? <Skeleton h={64} w="100%" accessibilityLabel="Loading color options" />
              : Controls ? <Controls />
                : <Text c="secondary">These options are unavailable.</Text>}
          </Block>
        )}
      </Block>
    </Card>
  );
}
