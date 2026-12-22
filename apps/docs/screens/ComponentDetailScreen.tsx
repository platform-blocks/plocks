import { componentRoute } from '../utils/componentRoute';
import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { StyleSheet, ScrollView, type View } from 'react-native';
import { useRouter } from 'expo-router';
import { Text, Badge, Block, Button, Card, Chip, Flex, Loader, Tabs, useI18n, TableOfContents, Link, hasDOM, isWeb, useBreakpoint, useDeviceInfo } from '@plocks/ui';
import { Markdown } from '@plocks/code';
import { GlobalChartsRoot } from '@plocks/charts';
import { RouteLink } from '../components/RouteLink';
import { getChartDoc, getRelatedCharts } from '../config/charts';
import { DOCS_CHART_INTERACTION_CONFIG } from '../config/chartInteraction';
import { useBrowserTitle } from '../hooks/useBrowserTitle';
import { useFragmentScroll } from '../hooks/useFragmentScroll';
import { DemoRenderer } from '../components/DemoRenderer';
import { DemoHeading } from '../components/DemoHeading';
import { buildDemoAnchors } from '../utils/demoAnchors';
import { PropTable } from '../components/PropTable';
import { DocsPage } from '../components/DocsPage';
import { DocsPageHeader } from '../components/DocsPageHeader';
import { CopyPageMenu } from '../components/CopyPageMenu';
import { ComponentResourceLinks } from '../components/ComponentResourceLinks';
import { PackageInstallCommand } from '../components/PackageInstallCommand';
import { formatTitle, resolveRouteMeta, normalizeDescriptionHeadings } from '../config/routeSeo';
import { SnackQRCode } from '../components/SnackQRCode';
import {
  hasNewDemosArtifacts,
  type ComponentPageData,
  type NewDemo,
  loadDemoComponentNew,
  getComponentMeta as getNewComponentMeta,
  type ComponentMeta,
  type PlaygroundMeta,
  type RelatedHookMeta
} from '../utils/demosLoader';
import { ComponentPlayground } from '../components/playground/ComponentPlayground';
import { getPlaygroundConfig, type ComponentPlaygroundConfig } from '../components/playground/registry';

interface ComponentDetailScreenProps { component?: string; data?: ComponentPageData }

interface DemoSectionProps {
  demo: NewDemo;
  eager: boolean;
  isChart: boolean;
  onReady: () => void;
  description?: string;
  /** Fragment id that deep-links to this demo. */
  anchorId: string;
}

/** Matches the `opacity: 0.7` the page-level description is dimmed with. */
const DEMO_DESCRIPTION_STYLE = { opacity: 0.7 };

function DemoSection({ demo, eager, isChart, onReady, description, anchorId }: DemoSectionProps) {
  const section = useRef<View>(null);
  const [nearViewport, setNearViewport] = useState(false);
  const active = eager || !isWeb || nearViewport;
  const [Demo, setDemo] = useState<React.ComponentType | null>(null);

  useEffect(() => {
    if (active) return;
    const element = section.current as unknown as Element | null;
    if (!element || typeof IntersectionObserver === 'undefined') {
      setNearViewport(true);
      return;
    }
    // Start nearby examples before they enter the viewport and retain them after scrolling away.
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        React.startTransition(() => setNearViewport(true));
      }
    }, { rootMargin: '1000px 0px' });
    observer.observe(element);
    return () => observer.disconnect();
  }, [active]);

  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    loadDemoComponentNew(demo.component, demo.id).then(component => {
      if (cancelled || !component) return;
      const mount = () => {
        setDemo(() => component);
        onReady();
      };
      if (eager || !isWeb) mount();
      else React.startTransition(mount);
    });
    return () => { cancelled = true; };
  }, [active, demo.component, demo.id, eager, onReady]);

  let preview: React.ReactNode = (
    <Flex direction="row" align="center" gap={8}>
      {active && <Loader size="sm" />}
      <Text variant="p" c="muted">Loading demo…</Text>
    </Flex>
  );
  if (Demo) {
    preview = isChart ? (
      <GlobalChartsRoot style={{ width: '100%', alignItems: 'center' }} config={DOCS_CHART_INTERACTION_CONFIG}>
        <Demo />
      </GlobalChartsRoot>
    ) : <Demo />;
  }
  const sectionChildren: React.ReactNode[] = [];

  sectionChildren.push(
    <DemoHeading key="title" id={anchorId}>
      {demo.title}
    </DemoHeading>
  );

  if (description) {
    sectionChildren.push(
      // Same recessed treatment as the component description under the page
      // title, so a demo's blurb reads as support text rather than as content.
      <Block key="description" style={DEMO_DESCRIPTION_STYLE}>
        <Markdown>{description}</Markdown>
      </Block>
    );
  }

  sectionChildren.push(
    <DemoRenderer key="demo" demo={demo} preview={preview} highlightCode={active} />
  );

  return (
    // No gap: the heading, description and demo card read as one unit.
    <Block ref={section} gap={0}>
      {sectionChildren}
    </Block>
  );
}
interface ComponentContentProps {
  component: string;
  newMeta: ComponentMeta | null;
  effectiveDemos: any[];
  hasDemos: boolean;
  hasProps: boolean;
  componentProps: any[];
  onDemoReady: () => void;
  getLocalizedDescription: (demo: any) => string;
  playgroundMeta: PlaygroundMeta | null;
  playgroundConfig: ComponentPlaygroundConfig | null;
  componentMarkdown: string | null;
  onTabChange?: (tabKey: string) => void;
  /** Render the inline scrollspy TOC below the header (Examples tab, desktop only). */
  showToc?: boolean;
}

/**
 * Cancels the horizontal half of the Tabs panel's own padding, keeping its
 * vertical padding. Deliberately a plain object, not `StyleSheet.create`:
 * `Tabs` builds its panel style from a factory that returns plain objects, so
 * react-native-web applies it as an *inline* style — a registered style here
 * would compile to a class and lose to it.
 */
const TABS_CONTENT_STYLE = { paddingLeft: 0, paddingRight: 0 };

/** One section per hook: its name, signature and JSDoc summary. */
function relatedHooksMarkdown(hooks: RelatedHookMeta[]): string {
  return hooks
    .map((hook) =>
      [`### ${hook.name}`, hook.signature ? `\`\`\`ts\n${hook.signature}\n\`\`\`` : '', hook.summary ?? '']
        .filter(Boolean)
        .join('\n\n')
    )
    .join('\n\n');
}

const ComponentContent = React.memo(function ComponentContent({
  component,
  newMeta,
  effectiveDemos,
  hasDemos,
  hasProps,
  componentProps,
  onDemoReady,
  getLocalizedDescription,
  playgroundMeta,
  playgroundConfig,
  componentMarkdown,
  onTabChange,
  showToc,
}: ComponentContentProps) {
  const { platform: { isWeb, isNative } } = useDeviceInfo();
  // Fragment id per demo, so every example heading is its own permalink.
  const demoAnchors = React.useMemo(() => buildDemoAnchors(effectiveDemos), [effectiveDemos]);

  const tabItems: Array<{ key: string; label: string; content: React.ReactNode; subLabel?: React.ReactNode }> = [];
  const resourceLinks = Array.isArray(newMeta?.resources)
    ? (newMeta?.resources as Array<{ label?: string; href?: string }>).filter((entry) => typeof entry?.href === 'string')
    : [];
  const relatedCharts = newMeta?.category === 'charts' ? getRelatedCharts(component) : [];

  tabItems.push({
    key: 'demos',
    label: 'Examples',
    subLabel: hasDemos ? <Badge size="xs" color="gray">{effectiveDemos.length}</Badge> : undefined,
    content: hasDemos ? (
      <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false}>
        <Block style={{ gap: 24 }}>
          {effectiveDemos.map((demo, index) => (
            <DemoSection
              key={demo.fullId}
              demo={demo}
              eager={index === 0}
              isChart={newMeta?.category === 'charts'}
              onReady={onDemoReady}
              description={getLocalizedDescription(demo)}
              anchorId={demoAnchors[demo.id]}
            />
          ))}
        </Block>
      </ScrollView>
    ) : (
      <Card style={{ padding: 32, alignItems: 'center' }}>
        <Text style={{ fontSize: 16, color: '#666', textAlign: 'center' }}>No examples available for this component.</Text>
      </Card>
    )
  });

  tabItems.push({
    key: 'props',
    label: 'Properties',
    subLabel: hasProps ? <Badge size="xs" color="gray">{componentProps.length}</Badge> : undefined,
    content: hasProps ? <PropTable props={componentProps} /> : (
      <Card style={{ padding: 32, alignItems: 'center' }}>
        <Text style={{ fontSize: 16, color: '#666', textAlign: 'center' }}>No documented props yet.</Text>
      </Card>
    )
  });

  const relatedHooks = newMeta?.hooks ?? [];
  if (relatedHooks.length > 0) {
    tabItems.push({
      key: 'hooks',
      label: 'Hooks',
      subLabel: <Badge size="xs" color="gray">{relatedHooks.length}</Badge>,
      content: <Markdown>{relatedHooksMarkdown(relatedHooks)}</Markdown>,
    });
  }

  if (playgroundMeta) {
    tabItems.push({
      key: 'playground',
      label: playgroundMeta.label || 'Playground',
      content: (
        <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false}>
          <Block style={{ gap: 16 }}>
            {playgroundMeta.description ? (
              <Markdown>{playgroundMeta.description}</Markdown>
            ) : null}
            {playgroundConfig ? (
              <ComponentPlayground
                component={component}
                propsMeta={componentProps || []}
                config={playgroundConfig}
              />
            ) : (
              <Card style={{ padding: 24 }}>
                <Text variant="p">
                  Playground "{playgroundMeta.id}" is declared in metadata but missing a configuration entry.
                </Text>
              </Card>
            )}
          </Block>
        </ScrollView>
      )
    });
  }

  return (
    <>
      <DocsPageHeader
        action={isWeb ? (
          <CopyPageMenu
            pageTitle={newMeta?.title || component}
            targetSelector={`#main-content-${component}`}
            markdown={componentMarkdown || undefined}
          />
        ) : undefined}
      >
        {newMeta?.title || component}
      </DocsPageHeader>

      {isNative && (
        <Flex direction="row" justify="flex-end">
          <CopyPageMenu
            pageTitle={newMeta?.title || component}
            targetSelector={`#main-content-${component}`}
            markdown={componentMarkdown || undefined}
          />
        </Flex>
      )}

      <Block style={{ opacity: 0.7 }}>
        {newMeta?.description ? (
          <Markdown mb={16}>
            {normalizeDescriptionHeadings(newMeta.description)}
          </Markdown>
        ) : null}
      </Block>

      <ComponentResourceLinks component={component} meta={newMeta} />

      {newMeta?.packageName && newMeta.packageName !== '@plocks/ui' && (
        <PackageInstallCommand packageName={newMeta.packageName} />
      )}

      {/* Tabs on the left, sticky TOC on the right — the TOC column starts
          below the header instead of alongside it. */}
      <Block style={styles.tabsRow}>
        <Tabs
          key={`tabs-${component}`}
          variant="line"
          items={tabItems}
          onChange={onTabChange}
          style={styles.tabsColumn}
          // Tab panels carry the page's own gutter, not a second one of their
          // own: demo cards and running text align to the same left edge as the
          // header above the tabs.
          contentStyle={TABS_CONTENT_STYLE}
        />

        {showToc && (
          <Block style={styles.sidebarContainer}>
            <Block style={styles.stickyToc}>
              <TableOfContents
                key={`toc-${component}`}
                container={`#main-content-${component}`}
                variant="ghost"
                size="sm"
              />
              <SnackQRCode component={component} />
            </Block>
          </Block>
        )}
      </Block>

      {relatedCharts.length > 0 && (
        <Card style={{ padding: 20, marginTop: 24, gap: 12 }}>
          <Text variant="h2" fw="semibold">Related charts</Text>
          <Flex direction="row" gap={8} wrap="wrap">
            {relatedCharts.map((related) => (
              <RouteLink key={related.slug} href={`/charts/${related.slug}`} accessibilityLabel={related.title}>
                <Chip size="sm" variant="outline">{related.title}</Chip>
              </RouteLink>
            ))}
          </Flex>
        </Card>
      )}

      {resourceLinks.length > 0 && (
        <Card style={{ padding: 20, marginTop: 24, gap: 12 }}>
          <Text variant="h2" fw="semibold">Further reading</Text>
          <Flex direction="column" gap={10}>
            {resourceLinks.map((resource) => (
              <Link
                key={`${resource.href}-${resource.label ?? resource.href}`}
                href={resource.href}
                target="_blank"
                external
                variant="hover-underline"
                size="sm"
              >
                {resource.label || resource.href}
              </Link>
            ))}
          </Flex>
        </Card>
      )}
    </>
  );
});

export default function ComponentDetailScreen({ component = 'Unknown', data }: ComponentDetailScreenProps) {
  const router = useRouter();
  const pageData = data;
  const { locale } = useI18n();
  const [previewRevision, setPreviewRevision] = useState(0);
  const onDemoReady = useCallback(() => {
    if (hasDOM && window.location.hash) setPreviewRevision(value => value + 1);
  }, []);
  // Derived during render, not loaded in an effect. Demo metadata — title,
  // description, and source code — is available synchronously from the generated
  // artifacts, but routing it through an effect meant it was missing during
  // static rendering: every prerendered component page said "No examples
  // available for this component" and shipped none of the example prose or code.
  // Only the interactive preview component is genuinely async (see below).
  const newDemos = useMemo(
    () => pageData?.demos ?? [],
    [pageData]
  );
  // Track the active tab so only the Examples tab shows the TOC.
  const [activeTab, setActiveTab] = useState('demos');
  const handleTabChange = useCallback((tabKey: string) => setActiveTab(tabKey), []);
  // Reset to the first tab whenever the viewed component changes (Tabs is re-keyed
  // too). Adjusting state during render (React's recommended pattern) avoids a
  // setState-in-effect.
  const [prevComponent, setPrevComponent] = useState(component);
  if (component !== prevComponent) {
    setPrevComponent(component);
    setActiveTab('demos');
  }

  // Determine if we should show side-by-side layout (desktop)
  const breakpoint = useBreakpoint();
  const isDesktop = breakpoint === 'lg' || breakpoint === 'xl';

  // Helper function to get localized description (stable so ComponentContent memo holds)
  const getLocalizedDescription = useCallback((demo: any) => {
    if (demo.localizedDescriptions && demo.localizedDescriptions[locale]) {
      return demo.localizedDescriptions[locale];
    }
    // Fallback to English if current locale is not available
    if (demo.localizedDescriptions && demo.localizedDescriptions.en) {
      return demo.localizedDescriptions.en;
    }
    // Final fallback to the default description
    return demo.description;
  }, [locale]);

  useBrowserTitle(formatTitle(resolveRouteMeta(componentRoute(component)).title));

  // A deep-linked heading may move as a nearby interactive preview mounts.
  useFragmentScroll(component, previewRevision);

  const effectiveDemos = newDemos;
  const hasDemos = effectiveDemos.length > 0;
  // These lookups depend only on `component`; memoize so resize/locale renders don't re-run them.
  const componentProps = pageData?.props ?? [];
  const hasProps = componentProps.length > 0;
  const newMeta = useMemo(
    () => {
      if (!hasNewDemosArtifacts()) return null;
      const meta = getNewComponentMeta(component);
      const chartDoc = meta?.category === 'charts' ? getChartDoc(component) : null;
      return chartDoc && meta
        ? { ...meta, description: chartDoc.summary, resources: chartDoc.resources }
        : meta;
    },
    [component]
  );
  const componentMarkdown = pageData?.markdown ?? null;
  const playgroundMeta = newMeta?.playground || null;
  const playgroundConfig = useMemo(
    () => (playgroundMeta ? getPlaygroundConfig(playgroundMeta.id) : null),
    [playgroundMeta]
  );

  // No loading gate: everything this screen renders except the interactive demo
  // previews is available synchronously, so the documentation is present in the
  // first (and prerendered) paint instead of behind a spinner.

  if (!newMeta || !pageData) {
    return (
      <DocsPage>
        <Block style={styles.content}>
          <Text variant="h1" style={{ marginBottom: 16 }}>Component not found</Text>
          <Text variant="p" style={{ marginBottom: 24 }}>The component "{component}" could not be found in the documentation.</Text>
          <Button title="Back to Components" onPress={() => router.push('/components')} />
        </Block>
      </DocsPage>
    );
  }

  // Shared props for both layout branches (#7 — single source of truth)
  const contentProps: ComponentContentProps = {
    component,
    newMeta,
    effectiveDemos,
    hasDemos,
    hasProps,
    componentProps,
    onDemoReady,
    getLocalizedDescription,
    playgroundMeta,
    playgroundConfig,
    componentMarkdown,
    onTabChange: handleTabChange,
    // The TOC lists the example headings, so it only makes sense on that tab.
    showToc: isDesktop && activeTab === 'demos',
  };

  return (
    <DocsPage id={`main-content-${component}`}>
      <ComponentContent {...contentProps} />
    </DocsPage>
  );
}

const styles = StyleSheet.create({
  content: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1
  },
  tabsRow: {
    flex: 1,
    flexDirection: 'row',
    gap: 24,
  },
  tabsColumn: {
    flex: 1,
    minWidth: 0, // Prevents flex item from overflowing
  },
  sidebarContainer: {
    width: 280,
    flexShrink: 0,
  },
  stickyToc: {
    position: 'sticky' as any,
    top: 20,
    overflow: 'auto' as any,
    gap: 16,
  },
});
