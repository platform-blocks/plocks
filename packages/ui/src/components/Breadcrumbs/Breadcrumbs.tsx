import React, { useEffect, useRef } from 'react';
import { Linking, Pressable, View } from 'react-native';
import type { ViewStyle } from 'react-native';

import { a11yProps } from '../../core/accessibility/a11yProps';
import { factory } from '../../core/factory';
import { createThemedStyles } from '../../core/hooks/useThemedStyles';
import { hasDOM, isWeb, webProps } from '../../core/platform';
import { useTheme } from '../../core/theme/ThemeProvider';
import { getControlSize, resolveFontSize, stepDown } from '../../core/theme/tokens';
import type { PlocksTheme, SizeValue } from '../../core/theme/types';
import { mergeSlotProps } from '../../core/utils/mergeSlotProps';
import { extractStyleProps, useStyleProps } from '../../core/utils/spacing';
import { Icon } from '../Icon';
import { Menu, MenuDropdown, MenuItem } from '../Menu';
import { OverflowList } from '../OverflowList';
import { Text } from '../Text';
import type { BreadcrumbItem, BreadcrumbsProps } from './types';

/**
 * Metrics derive from the theme's font-size scale: the label renders at
 * `size`, icons match the label, separators sit half a font-size away, and each
 * item keeps a compact-control minimum height as its touch target.
 */
const getBreadcrumbStyles = createThemedStyles((theme: PlocksTheme, size: SizeValue) => {
  const fontSize = resolveFontSize(theme, size);
  const separatorSpacing = Math.max(4, Math.round(fontSize / 2));
  const minHeight =
    typeof size === 'number' ? Math.max(16, Math.round(size * 1.75)) : getControlSize(theme, stepDown(size)).height;
  return {
    fontSize,
    iconSize: fontSize,
    root: { flexDirection: 'row', alignItems: 'center', flexWrap: isWeb ? 'wrap' : undefined } as ViewStyle,
    listItem: { flexDirection: 'row', alignItems: 'center' } as ViewStyle,
    item: { flexDirection: 'row', alignItems: 'center', minHeight } as ViewStyle,
    disabled: { opacity: 0.5 } as ViewStyle,
    pressed: { opacity: 0.7 } as ViewStyle,
    icon: { marginEnd: Math.max(4, Math.round(separatorSpacing / 2)) } as ViewStyle,
    separator: { marginHorizontal: separatorSpacing, alignItems: 'center', justifyContent: 'center' } as ViewStyle,
    separatorText: { fontSize: Math.max(10, fontSize - 2), color: theme.text.muted },
    collapseList: { flexDirection: 'row', alignItems: 'center', width: '100%' } as ViewStyle,
    overflowTrigger: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight,
      minWidth: Math.round(fontSize * 1.5),
      borderRadius: 4,
    } as ViewStyle,
  };
});

/**
 * Collapses the middle of a long trail to `first … last` when `maxItems` is
 * exceeded.
 */
function getDisplayItems(items: BreadcrumbItem[], maxItems: number | undefined): BreadcrumbItem[] {
  if (!maxItems || items.length <= maxItems) return items;
  if (maxItems <= 2) return [items[0], items[items.length - 1]];
  return [items[0], { label: '...', disabled: true }, items[items.length - 1]];
}

/** Follows an `href`-only item picked from the overflow menu. */
function followHref(href: string) {
  if (isWeb) {
    if (hasDOM) window.location.assign(href);
    return;
  }
  Linking.openURL(href).catch(() => undefined);
}

/**
 * A breadcrumb trail: a labelled `navigation` landmark holding a list of links,
 * the last item marked `aria-current="page"`, separators hidden from assistive
 * technology. Items keep their reading order under RTL (the row flips).
 */
export const Breadcrumbs = factory<{
  props: BreadcrumbsProps;
  ref: View;
}>((props, ref) => {
  const {
    items,
    separator = '/',
    maxItems,
    collapse = false,
    overflowLabel = 'Show hidden breadcrumbs',
    size = 'md',
    showIcons = true,
    style,
    textStyle,
    separatorStyle,
    accessibilityLabel = 'Breadcrumb',
    labelProps,
    separatorProps,
    testID,
    ...rest
  } = props;

  const theme = useTheme();
  const { styleProps } = extractStyleProps(rest);
  const spacingStyle = useStyleProps(styleProps);
  const styles = getBreadcrumbStyles(theme, size);

  const collapseEnabled = !!collapse;
  // Without `collapse`, `maxItems` keeps its fixed `first … last` shape.
  const displayItems = collapseEnabled ? items : getDisplayItems(items, maxItems);
  const minVisible = Math.max(1, Math.floor((typeof collapse === 'object' ? collapse.minVisible : undefined) ?? 1));

  // Web: OverflowList keeps an invisible copy of the trail to measure. It is
  // aria-hidden already; `inert` also takes its links out of the tab order.
  const collapseListRef = useRef<View>(null);
  useEffect(() => {
    if (!isWeb || !collapseEnabled) return;
    const list = collapseListRef.current as unknown as { firstElementChild?: { children?: ArrayLike<{ setAttribute?: (name: string, value: string) => void }> } } | null;
    list?.firstElementChild?.children?.[1]?.setAttribute?.('inert', '');
  }, [collapseEnabled]);

  const renderIcon = (icon: React.ReactNode, color: string) => {
    // An <Icon name="…" /> is re-rendered at the label's size and color;
    // anything else renders as given.
    if (React.isValidElement<{ name?: unknown }>(icon) && typeof icon.props.name === 'string') {
      return <Icon name={icon.props.name} size={styles.iconSize} color={color} />;
    }
    return icon;
  };

  const renderItem = (item: BreadcrumbItem, isLast: boolean) => {
    const isClickable = !item.disabled && !isLast && !!(item.href || item.onPress);

    // Trail items are de-emphasized against the current page, but only by one
    // step: `muted` at a light weight is under 3:1 on light backgrounds.
    const textColor = isLast ? theme.text.primary : theme.text.secondary;

    const content = (
      <>
        {showIcons && item.icon ? (
          <View style={styles.icon} {...a11yProps({ hidden: true })}>
            {renderIcon(item.icon, textColor)}
          </View>
        ) : null}
        <Text
          {...mergeSlotProps(
            {
              size: styles.fontSize,
              c: isLast ? ('primary' as const) : ('secondary' as const),
              fw: isLast ? ('600' as const) : ('500' as const),
              style: textStyle,
            },
            labelProps
          )}
        >
          {item.label}
        </Text>
      </>
    );

    if (isClickable) {
      return (
        <Pressable
          {...a11yProps({ role: 'link' })}
          // Web: an href-only item is a real link (new tab, copy address, …).
          {...webProps({ href: item.onPress ? undefined : item.href })}
          onPress={item.onPress}
          style={({ pressed }) => [styles.item, pressed && styles.pressed]}
        >
          {content}
        </Pressable>
      );
    }

    return (
      <View
        style={[styles.item, item.disabled && styles.disabled]}
        {...a11yProps({ current: isLast ? 'page' : undefined, accessible: isLast || undefined })}
      >
        {content}
      </View>
    );
  };

  const renderSeparator = () => (
    <View style={[styles.separator, separatorStyle]} {...a11yProps({ hidden: true })}>
      {typeof separator === 'string' ? (
        <Text {...mergeSlotProps({ style: styles.separatorText }, separatorProps)}>{separator}</Text>
      ) : (
        separator
      )}
    </View>
  );

  const renderListItem = (item: BreadcrumbItem, index: number, total: number) => {
    const isLast = index === total - 1;
    return (
      <View key={`${index}-${item.label}`} {...a11yProps({ role: 'listitem' })} style={styles.listItem}>
        {renderItem(item, isLast)}
        {!isLast && renderSeparator()}
      </View>
    );
  };

  // `collapse`: OverflowList measures the trail and hands back the leading
  // links that did not fit. They go into a menu behind a "…" trigger; the last
  // `minVisible` links are never put in the menu — when the list could not
  // keep them, they render beside the trigger instead.
  const renderOverflow = (hidden: BreadcrumbItem[]) => {
    const pinnedFrom = Math.max(0, items.length - minVisible);
    const menuItems = hidden.slice(0, pinnedFrom);
    return (
      <View style={styles.listItem}>
        {menuItems.length > 0 && (
          <View {...a11yProps({ role: 'listitem' })} style={styles.listItem}>
            <Menu>
              <Pressable
                {...a11yProps({ role: 'button', label: overflowLabel })}
                style={({ pressed }) => [styles.overflowTrigger, pressed && styles.pressed]}
              >
                <Text {...mergeSlotProps({ size: styles.fontSize, c: 'secondary' as const, fw: '500' as const, style: textStyle }, labelProps)}>
                  …
                </Text>
              </Pressable>
              <MenuDropdown>
                {menuItems.map((item, index) => (
                  <MenuItem
                    key={`${index}-${item.label}`}
                    disabled={item.disabled}
                    startSection={showIcons && item.icon ? renderIcon(item.icon, theme.text.secondary) : undefined}
                    onPress={item.onPress ?? (item.href ? () => followHref(item.href!) : undefined)}
                  >
                    {item.label}
                  </MenuItem>
                ))}
              </MenuDropdown>
            </Menu>
            {renderSeparator()}
          </View>
        )}
        {hidden.slice(pinnedFrom).map((item, offset) => renderListItem(item, pinnedFrom + offset, items.length))}
      </View>
    );
  };

  return (
    <View
      ref={ref}
      testID={testID}
      {...a11yProps({ role: 'navigation', label: accessibilityLabel })}
      style={[styles.root, spacingStyle, style]}
    >
      {collapseEnabled ? (
        <View ref={collapseListRef} {...a11yProps({ role: 'list' })} style={styles.collapseList}>
          <OverflowList
            data={items}
            collapseFrom="start"
            gap={0}
            maxVisibleItems={maxItems}
            renderItem={(item, index) => renderListItem(item, index, items.length)}
            renderOverflow={renderOverflow}
          />
        </View>
      ) : (
        <View {...a11yProps({ role: 'list' })} style={styles.root}>
          {displayItems.map((item, index) => renderListItem(item, index, displayItems.length))}
        </View>
      )}
    </View>
  );
}, { displayName: 'Breadcrumbs' });
