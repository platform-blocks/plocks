import React, { useCallback, useEffect, useId, useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedProps, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { G, Rect as SvgRect, Text as SvgText } from 'react-native-svg';

import {
  ChartContainer,
  ChartLegend,
  ChartTitle,
  estimateChartTextWidth,
  measureChartLegendBand,
  measureChartTitleBand,
  resolveChartLegendPosition,
} from '../../ChartBase';
import { CellGridHitTester } from '../../core/hittest/grid';
import type { HitSeries, Mark } from '../../core/hittest/types';
import { useActiveTarget, useOptionalChartInteraction } from '../../interaction/ChartInteractionContext';
import { useChartPointer } from '../../interaction/useChartPointer';
import { useChartTheme } from '../../theme/ChartThemeContext';
import type { ChartInteractionEvent } from '../../types';
import { formatPercentage } from '../../utils';
import { parseColor } from '../../utils/colorScale';
import { buildTreemapTree, layoutTreemap, type PlacedTreemapNode, type TreemapRect, type TreemapTreeNode } from './layout';
import type { TreemapChartProps, TreemapChartTile } from './types';

const AnimatedG = Animated.createAnimatedComponent(G);

/** Opacity of tiles off the hovered path. */
const DIM_OPACITY = 0.45;
const FADE_MS = 260;
/** Outer margin around the tiles, in px. */
const PAD = 8;
/** Space kept between a label and the edges of its tile, in px. */
const LABEL_INSET = 6;
/** Height of the breadcrumb row `zoomOnClick` adds above the tiles. */
const BREADCRUMB_HEIGHT = 32;
/** Narrowest tile that gets a (shortened) label. */
const MIN_LABEL_WIDTH = 28;

const DARK_LABEL = '#1f2937';
const LIGHT_LABEL = '#ffffff';

/** Dark or white text, whichever has the higher WCAG contrast on `fill`. */
export const readableOn = (fill: string): string => {
  const rgb = parseColor(fill);
  if (!rgb) return LIGHT_LABEL;
  const channel = (c: number) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  const luminance = 0.2126 * channel(rgb.r) + 0.7152 * channel(rgb.g) + 0.0722 * channel(rgb.b);
  // #1f2937 has a relative luminance of about 0.0185.
  return (luminance + 0.05) / (0.0185 + 0.05) > 1.05 / (luminance + 0.05) ? DARK_LABEL : LIGHT_LABEL;
};

const defaultValueFormatter = (value: number) => {
  try {
    return Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(value);
  } catch {
    return String(value);
  }
};

/** A share as a percentage, with a decimal only when whole percents would read as 0. */
const formatShare = (value: number, total: number) =>
  formatPercentage(value, total, total > 0 && value / total < 0.095 ? 1 : 0);

/** `text`, shortened with an ellipsis until it fits `maxWidth`, or null when not even two characters do. */
const fitText = (text: string, fontSize: number, maxWidth: number): string | null => {
  if (!text || maxWidth <= 0) return null;
  if (estimateChartTextWidth(text, fontSize) <= maxWidth) return text;
  for (let length = text.length - 1; length >= 2; length -= 1) {
    const candidate = `${text.slice(0, length).trimEnd()}…`;
    if (estimateChartTextWidth(candidate, fontSize) <= maxWidth) return candidate;
  }
  return null;
};

const toTile = (tree: TreemapTreeNode, total: number): TreemapChartTile => {
  const parentValue = tree.parent && tree.parent.depth > 0 ? tree.parent.value : total;
  return {
    key: tree.key,
    name: tree.node.name,
    value: tree.value,
    color: tree.color,
    depth: tree.depth,
    node: tree.node,
    path: tree.path,
    parentValue,
    total,
    shareOfParent: parentValue > 0 ? tree.value / parentValue : 0,
    shareOfTotal: total > 0 ? tree.value / total : 0,
    hasChildren: tree.children.length > 0,
    data: tree.node.data,
  };
};

interface TileLabel {
  key: string;
  x: number;
  y: number;
  name: string;
  value: string | null;
  color: string;
  header: boolean;
}

// --- Plot ---------------------------------------------------------------------

interface TreemapPlotProps {
  tree: TreemapTreeNode;
  width: number;
  height: number;
  /** Box the tiles (and, with `zoomOnClick`, the breadcrumb above them) are drawn in */
  plot: TreemapRect;
  gap: number;
  padding: number;
  radius: number;
  withLabels: boolean;
  withValues: boolean;
  labelColor?: string;
  labelFontSize: number;
  zoomOnClick: boolean;
  rootLabel: string;
  animate: boolean;
  interactive: boolean;
  formatValue: (value: number) => string;
  tooltip: TreemapChartProps['tooltip'];
  onZoomChange: TreemapChartProps['onZoomChange'];
  onNodePress: TreemapChartProps['onNodePress'];
  onDataPointPress: TreemapChartProps['onDataPointPress'];
  onPress: TreemapChartProps['onPress'];
}

/**
 * Tiles, labels, breadcrumb and the gesture surface. Rendered inside ChartContainer
 * so its interaction hooks see the container's provider even when the chart stands alone.
 */
const TreemapPlot: React.FC<TreemapPlotProps> = ({
  tree,
  width,
  height,
  plot,
  gap,
  padding,
  radius,
  withLabels,
  withValues,
  labelColor,
  labelFontSize,
  zoomOnClick,
  rootLabel,
  animate,
  interactive,
  formatValue,
  tooltip,
  onZoomChange,
  onNodePress,
  onDataPointPress,
  onPress,
}) => {
  const theme = useChartTheme();
  const seriesId = `treemap${useId()}`;
  const interaction = useOptionalChartInteraction();
  const register = interaction?.register;

  const byKey = useMemo(() => {
    const map = new Map<string, TreemapTreeNode>();
    const walk = (node: TreemapTreeNode) => {
      map.set(node.key, node);
      node.children.forEach(walk);
    };
    walk(tree);
    return map;
  }, [tree]);

  const [focusKey, setFocusKey] = useState('');
  const focus = (zoomOnClick ? byKey.get(focusKey) : undefined) ?? tree;
  const zoomTo = useCallback(
    (next: TreemapTreeNode) => {
      setFocusKey(next.key);
      onZoomChange?.(next.depth > 0 ? next.node : null, next.path);
    },
    [onZoomChange]
  );

  // --- Geometry ---
  const tiles = useMemo<TreemapRect>(() => {
    const band = zoomOnClick ? Math.min(BREADCRUMB_HEIGHT, plot.height) : 0;
    return { x: plot.x, y: plot.y + band, width: plot.width, height: Math.max(0, plot.height - band) };
  }, [plot, zoomOnClick]);
  const headerHeight = labelFontSize + 10;

  const placed = useMemo<PlacedTreemapNode[]>(
    () =>
      layoutTreemap(focus, tiles, {
        gap,
        padding,
        header: (_node, rect) =>
          withLabels && rect.height >= headerHeight * 2.5 && rect.width >= MIN_LABEL_WIDTH + LABEL_INSET * 2 ? headerHeight : 0,
      }),
    [focus, tiles, gap, padding, withLabels, headerHeight]
  );
  // A group is painted only where it shows around its children: the name strip or the padding.
  const drawn = useMemo(
    () => placed.filter((p) => !p.expanded || p.header > 0 || padding > 0),
    [placed, padding]
  );

  // --- Interaction ---
  const tooltipFormatter = tooltip?.formatter;
  const hitSeries = useMemo<HitSeries[]>(() => {
    const total = tree.value;
    const marks: Mark[] = placed.map((p) => {
      const tile = toTile(p.tree, total);
      const parentName = tile.depth > 1 ? tile.path[tile.depth - 2]?.name : null;
      const details = [
        formatValue(tile.value),
        parentName ? `${formatShare(tile.value, tile.parentValue)} of ${parentName}` : null,
        `${formatShare(tile.value, tile.total)} of total`,
      ].filter(Boolean).join(' · ');
      const custom = tooltipFormatter?.(tile);
      return {
        id: tile.key,
        pixel: { x: p.rect.x + p.rect.width / 2, y: p.rect.y + (p.expanded ? p.header / 2 : p.rect.height / 2) },
        value: tile.value,
        datum: tile,
        label: tile.path.map((n) => n.name).join(' › '),
        color: tile.color,
        extent: { rect: p.rect },
        formattedValue: typeof custom === 'string' ? custom : details,
        ...(typeof custom === 'string' ? {} : { customTooltip: custom ?? details }),
      };
    });
    // The tester takes the first rect under the pointer: children before their group.
    marks.reverse();
    return [{ id: seriesId, name: 'Treemap', visible: true, marks }];
  }, [placed, tree, formatValue, tooltipFormatter, seriesId]);

  const tester = useMemo(() => new CellGridHitTester(hitSeries), [hitSeries]);

  useEffect(() => {
    if (!register) return;
    register(seriesId, { frame: { kind: 'cartesian' } as any, geometry: { kind: 'cell' }, series: hitSeries });
    return () => register(seriesId, null);
  }, [register, seriesId, hitSeries]);

  const { handlers, ref: surfaceRef, onLayout: surfaceOnLayout } = useChartPointer({
    padding: { top: tiles.y, left: tiles.x, right: 0, bottom: 0 },
    plotWidth: tiles.width,
    plotHeight: tiles.height,
    enabled: interactive && Boolean(interaction),
    hover: true,
    press: true,
    tester,
    onPress: (e, target) => {
      if (!target) return;
      const tile = target.datum as TreemapChartTile;
      const event: ChartInteractionEvent<TreemapChartTile> = {
        nativeEvent: e.raw,
        chartX: tiles.width > 0 ? e.plotX / tiles.width : 0,
        chartY: tiles.height > 0 ? e.plotY / tiles.height : 0,
        dataY: tile.value,
        dataPoint: tile,
        distance: target.distance,
      };
      onNodePress?.(tile.node, tile.path);
      onDataPointPress?.(tile, event);
      onPress?.(event);
      if (!zoomOnClick) return;
      // Drill one level: into the pressed tile's ancestor directly under the group in view.
      let node = byKey.get(tile.key);
      while (node && node.parent && node.parent !== focus) node = node.parent;
      if (node && node.parent === focus && node.children.length > 0) zoomTo(node);
    },
  });

  // Hovering a tile keeps it and the groups around it lit and dims the rest.
  const { activeTarget } = useActiveTarget();
  const activeKey = activeTarget?.seriesId === seriesId ? (activeTarget.datum as TreemapChartTile | undefined)?.key : undefined;
  const lit = useMemo(() => {
    if (activeKey == null) return null;
    const set = new Set<string>();
    for (let node = byKey.get(activeKey); node && node.depth > 0; node = node.parent ?? undefined) set.add(node.key);
    return set;
  }, [activeKey, byKey]);

  // --- Animation: the tiles fade in on mount and after every zoom ---
  const alpha = useSharedValue(animate ? 0 : 1);
  useEffect(() => {
    if (!animate) {
      alpha.value = 1;
      return;
    }
    alpha.value = 0;
    alpha.value = withTiming(1, { duration: FADE_MS, easing: Easing.out(Easing.cubic) });
  }, [animate, focus, alpha]);
  const fadeProps = useAnimatedProps(() => ({ opacity: alpha.value }) as any);

  // --- Labels ---
  const labels = useMemo<TileLabel[]>(() => {
    if (!withLabels) return [];
    const out: TileLabel[] = [];
    const valueFontSize = Math.max(labelFontSize - 1, 8);
    drawn.forEach((p) => {
      const { rect } = p;
      const maxWidth = rect.width - LABEL_INSET * 2;
      if (rect.width < MIN_LABEL_WIDTH) return;
      const color = labelColor ?? readableOn(p.tree.color);
      if (p.expanded) {
        if (p.header <= 0) return;
        const name = fitText(p.tree.node.name, labelFontSize, maxWidth);
        if (name) out.push({ key: p.tree.key, x: rect.x + LABEL_INSET, y: rect.y + p.header / 2 + labelFontSize * 0.35, name, value: null, color, header: true });
        return;
      }
      if (rect.height < labelFontSize + LABEL_INSET) return;
      const name = fitText(p.tree.node.name, labelFontSize, maxWidth);
      if (!name) return;
      const roomForValue = withValues && rect.height >= labelFontSize + valueFontSize + LABEL_INSET * 2 + 2;
      const valueText = roomForValue ? formatValue(p.tree.value) : null;
      out.push({
        key: p.tree.key,
        x: rect.x + LABEL_INSET,
        y: rect.y + Math.min(LABEL_INSET, (rect.height - labelFontSize) / 2) + labelFontSize * 0.85,
        name,
        value: valueText && estimateChartTextWidth(valueText, valueFontSize) <= maxWidth ? valueText : null,
        color,
        header: false,
      });
    });
    return out;
  }, [withLabels, withValues, drawn, labelFontSize, labelColor, formatValue]);
  const valueFontSize = Math.max(labelFontSize - 1, 8);

  // --- Breadcrumb ---
  const trail = useMemo(() => {
    const out: TreemapTreeNode[] = [];
    for (let node: TreemapTreeNode | null = focus; node; node = node.parent) out.unshift(node);
    return out;
  }, [focus]);
  const crumbText = { color: theme.colors.textPrimary, fontSize: theme.fontSize.sm, fontFamily: theme.fontFamily };

  return (
    <>
      <Svg width={width} height={height} style={{ position: 'absolute', left: 0, top: 0 }} pointerEvents="none">
        <AnimatedG animatedProps={fadeProps}>
          {drawn.map((p) => (
            <SvgRect
              key={p.tree.key}
              testID={`treemap-tile-${p.tree.key}`}
              x={p.rect.x}
              y={p.rect.y}
              width={p.rect.width}
              height={p.rect.height}
              rx={Math.min(radius, p.rect.width / 2, p.rect.height / 2)}
              ry={Math.min(radius, p.rect.width / 2, p.rect.height / 2)}
              fill={p.tree.color}
              opacity={lit && !lit.has(p.tree.key) ? DIM_OPACITY : 1}
            />
          ))}
          {labels.map((label) => (
            <G key={label.key} opacity={lit && !lit.has(label.key) ? DIM_OPACITY : 1}>
              <SvgText
                testID={`treemap-label-${label.key}`}
                x={label.x}
                y={label.y}
                fill={label.color}
                fontSize={labelFontSize}
                fontFamily={theme.fontFamily}
                fontWeight={label.header ? '600' : '500'}
              >
                {label.name}
              </SvgText>
              {label.value != null && (
                <SvgText
                  testID={`treemap-value-${label.key}`}
                  x={label.x}
                  y={label.y + valueFontSize + 3}
                  fill={label.color}
                  fillOpacity={0.8}
                  fontSize={valueFontSize}
                  fontFamily={theme.fontFamily}
                >
                  {label.value}
                </SvgText>
              )}
            </G>
          ))}
        </AnimatedG>
      </Svg>
      {interactive && Boolean(interaction) && (
        <View
          ref={surfaceRef}
          onLayout={surfaceOnLayout}
          testID="treemap-gesture-surface"
          style={{ position: 'absolute', left: 0, top: 0, width, height }}
          {...handlers}
        />
      )}
      {zoomOnClick && (
        <View
          testID="treemap-breadcrumb"
          accessibilityRole={'navigation' as any}
          accessibilityLabel="Treemap path"
          style={{
            position: 'absolute',
            left: plot.x,
            top: plot.y,
            width: plot.width,
            height: tiles.y - plot.y,
            flexDirection: 'row',
            alignItems: 'center',
            overflow: 'hidden',
          }}
        >
          {trail.map((node, index) => {
            const name = node.depth === 0 ? rootLabel : node.node.name;
            const current = index === trail.length - 1;
            return (
              <React.Fragment key={node.key || 'root'}>
                {index > 0 && <Text style={[crumbText, { color: theme.colors.textSecondary, marginHorizontal: 4 }]}>›</Text>}
                {current ? (
                  <Text numberOfLines={1} style={[crumbText, { fontWeight: '600', flexShrink: 1 }]}>{name}</Text>
                ) : (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Back to ${name}`}
                    disabled={!interactive}
                    onPress={() => zoomTo(node)}
                    hitSlop={8}
                    style={{ flexShrink: 1 }}
                  >
                    <Text numberOfLines={1} style={[crumbText, { textDecorationLine: 'underline' }]}>{name}</Text>
                  </Pressable>
                )}
              </React.Fragment>
            );
          })}
        </View>
      )}
    </>
  );
};

// --- Chart --------------------------------------------------------------------

export const TreemapChart: React.FC<TreemapChartProps> = (props) => {
  const {
    data,
    w: width = 480,
    h: height = 320,
    title,
    subtitle,
    gap = 2,
    padding = 0,
    radius,
    colors,
    withLabels = true,
    withValues = true,
    labelColor,
    labelFontSize,
    valueFormatter,
    zoomOnClick = false,
    rootLabel = 'All',
    onZoomChange,
    onNodePress,
    legend,
    tooltip,
    disableAnimation = false,
    disabled = false,
    accessibilityLabel,
    style,
    onPress,
    onDataPointPress,
    ...rest
  } = props;

  const theme = useChartTheme();
  const reducedMotion = useReducedMotion();
  const palette = colors && colors.length > 0 ? colors : theme.colors.accentPalette;
  const tree = useMemo(
    () => buildTreemapTree(data, palette, theme.colors.background),
    [data, palette, theme.colors.background]
  );

  // --- Layout: the tiles fill whatever the title and legend leave ---
  const legendShown = legend?.show === true && tree.children.length > 0;
  const legendItems = useMemo(
    () => legend?.items ?? tree.children.map((child) => ({ label: child.node.name, color: child.color })),
    [legend?.items, tree]
  );
  const legendPosition = resolveChartLegendPosition(legend?.position, width);
  const legendBand = measureChartLegendBand({
    items: legendShown ? legendItems : undefined,
    containerWidth: width,
    position: legendPosition,
    fontSize: legend?.fontSize,
  });
  const titleBand = measureChartTitleBand(title, subtitle, { containerWidth: width });
  const plotLeft = PAD + legendBand.left;
  const plotTop = Math.max(PAD, titleBand) + legendBand.top;
  const plotWidth = Math.max(0, width - plotLeft - PAD - legendBand.right);
  const plotHeight = Math.max(0, height - plotTop - PAD - legendBand.bottom);
  const plot = useMemo<TreemapRect>(
    () => ({ x: plotLeft, y: plotTop, width: plotWidth, height: plotHeight }),
    [plotLeft, plotTop, plotWidth, plotHeight]
  );

  const formatValue = valueFormatter ?? defaultValueFormatter;

  const summary = useMemo(() => {
    if (tree.children.length === 0) return 'No data';
    return tree.children.map((child) => `${child.node.name} ${formatShare(child.value, tree.value)}`).join(', ');
  }, [tree]);

  return (
    <ChartContainer
      {...rest}
      w={width}
      h={height}
      style={style}
      disabled={disabled}
      // The breadcrumb's buttons have to stay reachable, so a zoomable chart is not one image.
      accessible={!zoomOnClick}
      accessibilityRole={zoomOnClick ? undefined : 'image'}
      accessibilityLabel={accessibilityLabel ?? summary}
      interactionConfig={{ multiTooltip: false, liveTooltip: tooltip?.show !== false }}
    >
      {(title || subtitle) && <ChartTitle title={title} subtitle={subtitle} />}
      <TreemapPlot
        tree={tree}
        width={width}
        height={height}
        plot={plot}
        gap={Math.max(0, gap)}
        padding={Math.max(0, padding)}
        radius={Math.max(0, radius ?? Math.min(theme.radius, 6))}
        withLabels={withLabels}
        withValues={withValues}
        labelColor={labelColor}
        labelFontSize={labelFontSize ?? theme.fontSize.xs + 1}
        zoomOnClick={zoomOnClick}
        rootLabel={rootLabel}
        animate={!disableAnimation && !disabled && !reducedMotion}
        interactive={!disabled}
        formatValue={formatValue}
        tooltip={tooltip}
        onZoomChange={onZoomChange}
        onNodePress={onNodePress}
        onDataPointPress={onDataPointPress}
        onPress={onPress}
      />
      {legendShown && (
        <ChartLegend
          items={legendItems}
          position={legendPosition}
          align={legend?.align}
          textColor={legend?.textColor}
          fontSize={legend?.fontSize}
          style={
            legendPosition === 'left' || legendPosition === 'right'
              ? { maxWidth: legendBand[legendPosition], top: titleBand }
              : { maxHeight: legendBand[legendPosition], ...(legendPosition === 'top' ? { top: titleBand } : null) }
          }
        />
      )}
    </ChartContainer>
  );
};

TreemapChart.displayName = 'TreemapChart';

export default TreemapChart;
