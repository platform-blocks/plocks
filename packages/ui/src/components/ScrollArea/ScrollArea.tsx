import React, { useCallback, useId, useMemo, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import type {
  LayoutChangeEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollViewProps,
  StyleProp,
  ViewStyle,
} from 'react-native';
import Svg, { Defs, LinearGradient as SvgLinearGradient, Rect, Stop } from 'react-native-svg';

import { factory } from '../../core/factory/factory';
import { isWeb } from '../../core/platform/flags';
import { resolveBg } from '../../core/theme/resolveColors';
import { resolveSurfaceBackground } from '../../core/theme/surfaces';
import { useTheme } from '../../core/theme/ThemeProvider';
import type { StyleProps } from '../../core/theme/types';
import { resolveStyleProps } from '../../core/utils/spacing';
import { Block } from '../Block';
import type { BlockProps, BlockStyleProps } from '../Block';
import { getBlockStyles } from '../Block/utils';
import { useSurfaceLevel } from '../Surface/SurfaceContext';

type ContentProps = BlockStyleProps & StyleProps;

/** Which axes fade: both, or only the horizontal / vertical edges. */
export type ScrollAreaFade = boolean | 'x' | 'y';

/** A scrollable Block with the same named layout props on its viewport and content. */
export interface ScrollAreaProps extends Omit<BlockProps, 'component' | 'children'>,
  Omit<ScrollViewProps, keyof BlockProps | 'contentContainerStyle' | 'children' | 'style'> {
  children?: React.ReactNode;
  /** Layout and spacing of the scrollable content. */
  contentProps?: ContentProps;
  /** Escape hatch for native ScrollView content behavior. */
  contentContainerStyle?: ScrollViewProps['contentContainerStyle'];
  /**
   * Fades the content out at an edge while more content is hidden past it; the
   * fade goes away once that edge is reached. `true` fades whichever edges have
   * hidden content, `'x'` only left/right, `'y'` only top/bottom.
   *
   * Web: a CSS `mask-image` on the viewport, so the content truly becomes
   * transparent (the scrollbar fades with it). Native: there is no mask without
   * an extra dependency, so a gradient from `scrollFadeColor` to transparent is
   * laid over each edge instead — it only looks like a fade when that color
   * matches what is behind the ScrollArea. The native overlays never take touches.
   * @default false
   */
  scrollFade?: ScrollAreaFade;
  /**
   * Length of the fade in px.
   * @default 32
   */
  scrollFadeSize?: number;
  /**
   * Native only: the color the edge overlays fade into — a `bg` token
   * (`'surface'`, `'subtle'`, …), palette shade or any color. Ignored on web,
   * where the fade is a real mask.
   * @default the ScrollArea's own `bg`, else the background of the nearest enclosing Surface (the page when there is none)
   */
  scrollFadeColor?: string;
}

type Edges = { top: boolean; bottom: boolean; left: boolean; right: boolean };
type Metrics = { x: number; y: number; contentW: number; contentH: number; viewW: number; viewH: number };

const NO_EDGES: Edges = { top: false, bottom: false, left: false, right: false };
/** Sub-pixel scroll positions never quite reach the end; treat this much as "at the edge". */
const EDGE_EPSILON = 1;

const computeEdges = (m: Metrics, fade: ScrollAreaFade): Edges => {
  const fadeX = fade === true || fade === 'x';
  const fadeY = fade === true || fade === 'y';
  const measured = m.viewW > 0 && m.viewH > 0;
  return {
    top: fadeY && m.y > EDGE_EPSILON,
    bottom: fadeY && measured && m.contentH - m.viewH - m.y > EDGE_EPSILON,
    left: fadeX && m.x > EDGE_EPSILON,
    right: fadeX && measured && m.contentW - m.viewW - m.x > EDGE_EPSILON,
  };
};

const sameEdges = (a: Edges, b: Edges) =>
  a.top === b.top && a.bottom === b.bottom && a.left === b.left && a.right === b.right;

/** One axis of the web mask: opaque in the middle, transparent at each fading end. */
const axisMask = (direction: 'bottom' | 'right', start: boolean, end: boolean, size: number) =>
  `linear-gradient(to ${direction}, ${start ? `transparent 0px, #000 ${size}px` : '#000 0px'}, ${
    end ? `#000 calc(100% - ${size}px), transparent 100%` : '#000 100%'})`;

/** The web `mask-image` style for the edges that currently hide content. */
const webMaskStyle = (edges: Edges, size: number): ViewStyle | null => {
  const layers: string[] = [];
  if (edges.top || edges.bottom) layers.push(axisMask('bottom', edges.top, edges.bottom, size));
  if (edges.left || edges.right) layers.push(axisMask('right', edges.left, edges.right, size));
  if (!layers.length) return null;
  const maskImage = layers.join(', ');
  return {
    maskImage,
    WebkitMaskImage: maskImage,
    ...(layers.length > 1 ? { maskComposite: 'intersect', WebkitMaskComposite: 'source-in' } : null),
  } as ViewStyle;
};

type EdgeName = keyof Edges;

const EDGE_VECTORS: Record<EdgeName, { x1: string; y1: string; x2: string; y2: string }> = {
  // Each runs from the solid outer edge to the transparent inner end.
  top: { x1: '0%', y1: '0%', x2: '0%', y2: '100%' },
  bottom: { x1: '0%', y1: '100%', x2: '0%', y2: '0%' },
  left: { x1: '0%', y1: '0%', x2: '100%', y2: '0%' },
  right: { x1: '100%', y1: '0%', x2: '0%', y2: '0%' },
};

const styles = StyleSheet.create({
  // A ScrollView's own defaults, so it fills the wrapper that now carries the layout props.
  viewport: { flexGrow: 1, flexShrink: 1 },
  edge: { position: 'absolute' },
});

const EDGE_INSETS: Record<EdgeName, ViewStyle> = {
  top: { top: 0, left: 0, right: 0 },
  bottom: { bottom: 0, left: 0, right: 0 },
  left: { top: 0, bottom: 0, left: 0 },
  right: { top: 0, bottom: 0, right: 0 },
};

/** Native stand-in for a mask: a gradient from the backdrop color to transparent over one edge. */
function FadeEdge({ edge, size, color, testID }: { edge: EdgeName; size: number; color: string; testID?: string }) {
  const id = `plocks-scroll-fade-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const vertical = edge === 'top' || edge === 'bottom';
  return (
    <View pointerEvents="none" testID={testID} accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
      style={[styles.edge, EDGE_INSETS[edge], vertical ? { height: size } : { width: size }]}>
      <Svg width="100%" height="100%">
        <Defs>
          <SvgLinearGradient id={id} {...EDGE_VECTORS[edge]}>
            <Stop offset="0%" stopColor={color} stopOpacity={1} />
            <Stop offset="100%" stopColor={color} stopOpacity={0} />
          </SvgLinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

type FadeHostProps = ScrollViewProps & {
  edges: Edges;
  fadeSize: number;
  fadeColor: string;
  style?: StyleProp<ViewStyle>;
};

/**
 * Native root while fading: the resolved Block style moves to a wrapper so the
 * overlays can sit over the ScrollView's edges; everything else (and the ref)
 * still goes to the ScrollView.
 */
const FadeHost = React.forwardRef<ScrollView, FadeHostProps>(function FadeHost(
  { edges, fadeSize, fadeColor, style, children, testID, ...scrollProps }, ref
) {
  return (
    <View style={style}>
      <ScrollView ref={ref} testID={testID} {...scrollProps} style={styles.viewport}>{children}</ScrollView>
      {(Object.keys(edges) as EdgeName[]).map((edge) => edges[edge]
        ? <FadeEdge key={edge} edge={edge} size={fadeSize} color={fadeColor} testID={testID ? `${testID}-fade-${edge}` : undefined} />
        : null)}
    </View>
  );
});

export const ScrollArea = factory<{ props: ScrollAreaProps; ref: ScrollView }>((props, ref) => {
  const {
    children, contentProps, contentContainerStyle,
    scrollFade = false, scrollFadeSize = 32, scrollFadeColor,
    onScroll, onLayout, onContentSizeChange, scrollEventThrottle,
    ...viewportProps
  } = props;
  const theme = useTheme();
  const surfaceLevel = useSurfaceLevel();
  const contentStyle = useMemo(() => [
    getBlockStyles({ gap: 0, ...contentProps }, theme),
    resolveStyleProps(contentProps ?? {}, theme),
    contentContainerStyle,
  ], [contentProps, contentContainerStyle, theme]);

  const metrics = useRef<Metrics>({ x: 0, y: 0, contentW: 0, contentH: 0, viewW: 0, viewH: 0 });
  const [edges, setEdges] = useState<Edges>(NO_EDGES);
  const fadeRef = useRef(scrollFade);
  fadeRef.current = scrollFade;

  const sync = useCallback(() => {
    const next = computeEdges(metrics.current, fadeRef.current);
    setEdges((previous) => (sameEdges(previous, next) ? previous : next));
  }, []);

  const handleScroll = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
    const m = metrics.current;
    m.x = contentOffset?.x ?? 0;
    m.y = contentOffset?.y ?? 0;
    if (contentSize) { m.contentW = contentSize.width; m.contentH = contentSize.height; }
    if (layoutMeasurement) { m.viewW = layoutMeasurement.width; m.viewH = layoutMeasurement.height; }
    sync();
    onScroll?.(event);
  }, [onScroll, sync]);

  const handleLayout = useCallback((event: LayoutChangeEvent) => {
    metrics.current.viewW = event.nativeEvent.layout.width;
    metrics.current.viewH = event.nativeEvent.layout.height;
    sync();
    onLayout?.(event);
  }, [onLayout, sync]);

  const handleContentSizeChange = useCallback((width: number, height: number) => {
    metrics.current.contentW = width;
    metrics.current.contentH = height;
    sync();
    onContentSizeChange?.(width, height);
  }, [onContentSizeChange, sync]);

  if (!scrollFade) {
    return (
      <Block {...{ ...viewportProps, onScroll, onLayout, onContentSizeChange, scrollEventThrottle,
        contentContainerStyle: contentStyle } as BlockProps} component={ScrollView}
        ref={ref as unknown as React.Ref<View>}>
        {children}
      </Block>
    );
  }

  // Edges are recomputed here too, so switching `scrollFade` between axes applies at once.
  const visible = computeEdges(metrics.current, scrollFade);
  const active: Edges = {
    top: edges.top && visible.top, bottom: edges.bottom && visible.bottom,
    left: edges.left && visible.left, right: edges.right && visible.right,
  };
  const tracking = {
    onScroll: handleScroll,
    onLayout: handleLayout,
    onContentSizeChange: handleContentSizeChange,
    scrollEventThrottle: scrollEventThrottle ?? 16,
    contentContainerStyle: contentStyle,
  };

  if (isWeb) {
    const mask = webMaskStyle(active, scrollFadeSize);
    return (
      <Block {...{ ...viewportProps, ...tracking } as BlockProps} component={ScrollView}
        style={mask ? [viewportProps.style, mask] : viewportProps.style}
        ref={ref as unknown as React.Ref<View>}>
        {children}
      </Block>
    );
  }

  const fadeColor = resolveBg(theme, scrollFadeColor ?? (typeof viewportProps.bg === 'string' ? viewportProps.bg : undefined))
    ?? resolveSurfaceBackground(theme, surfaceLevel);
  return (
    <Block {...{ ...viewportProps, ...tracking, edges: active, fadeSize: scrollFadeSize, fadeColor } as BlockProps}
      component={FadeHost as unknown as BlockProps['component']} ref={ref as unknown as React.Ref<View>}>
      {children}
    </Block>
  );
}, { displayName: 'ScrollArea' });
