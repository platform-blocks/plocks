import { useEffect, useState } from 'react';
import { Card, Skeleton, Text } from '@plocks/ui';

import type { ComponentPlaygroundConfig } from './registry';

type PlaygroundModule = typeof import('./ComponentPlayground');

interface PlaygroundPanelProps {
  component: string;
  /** Registry id from the component's metadata. */
  playgroundId: string;
  propsMeta: React.ComponentProps<PlaygroundModule['ComponentPlayground']>['propsMeta'];
}

interface Loaded {
  Playground: PlaygroundModule['ComponentPlayground'] | null;
  config: ComponentPlaygroundConfig | null;
}

/**
 * The Playground tab's content. The playground and its registry (every
 * component's controls and sample data) are fetched when the tab first renders,
 * so they stay out of the JavaScript every page loads.
 */
export function PlaygroundPanel({ component, playgroundId, propsMeta }: PlaygroundPanelProps) {
  const [loaded, setLoaded] = useState<Loaded | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([import('./ComponentPlayground'), import('./registry')])
      .then(([playground, registry]) => {
        if (active) setLoaded({ Playground: playground.ComponentPlayground, config: registry.getPlaygroundConfig(playgroundId) });
      })
      .catch(() => { if (active) setLoaded({ Playground: null, config: null }); });
    return () => { active = false; };
  }, [playgroundId]);

  if (!loaded) return <Skeleton h={320} radius="md" />;

  const { Playground, config } = loaded;
  if (!Playground) {
    return (
      <Card p="lg">
        <Text variant="p">The playground could not be loaded. Reload the page to try again.</Text>
      </Card>
    );
  }
  if (!config) {
    return (
      <Card p="lg">
        <Text variant="p">
          Playground "{playgroundId}" is declared in metadata but missing a configuration entry.
        </Text>
      </Card>
    );
  }
  return <Playground component={component} propsMeta={propsMeta} config={config} />;
}
